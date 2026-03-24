import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service';

export interface Webhook {
  id: string;
  user_id: string;
  url: string;
  events: string[];
  secret: string;
  active: boolean;
  created_at: Date;
  last_triggered_at: Date | null;
}

@Injectable()
export class WebhookService implements OnModuleInit {
  private readonly logger = new Logger(WebhookService.name);

  constructor(
    private configService: ConfigService,
    private databaseService: DatabaseService,
  ) {}

  async onModuleInit() {
    this.logger.log('WebhookService initialized');
  }

  // ==================== CRUD OPERATIONS ====================

  async getUserWebhooks(userId: string): Promise<Webhook[]> {
    const result = await this.databaseService.query(
      'SELECT * FROM webhooks WHERE user_id = $1 ORDER BY created_at DESC',
      [userId],
    );
    return result.rows.map((row) => ({
      ...row,
      events: Array.isArray(row.events) ? row.events : [],
    }));
  }

  async getWebhookById(webhookId: string, userId: string): Promise<Webhook | null> {
    const result = await this.databaseService.query(
      'SELECT * FROM webhooks WHERE id = $1 AND user_id = $2',
      [webhookId, userId],
    );
    if (result.rows.length === 0) return null;
    const row = result.rows[0];
    return {
      ...row,
      events: Array.isArray(row.events) ? row.events : [],
    };
  }

  async createWebhook(data: {
    userId: string;
    url: string;
    events: string[];
  }): Promise<Webhook> {
    // Generate secret
    const secret = this.generateSecret();

    const result = await this.databaseService.query(
      `INSERT INTO webhooks (user_id, url, events, secret, active) 
       VALUES ($1, $2, $3, $4, true) 
       RETURNING *`,
      [data.userId, data.url, JSON.stringify(data.events), secret],
    );

    return {
      ...result.rows[0],
      events: Array.isArray(result.rows[0].events) ? result.rows[0].events : [],
    };
  }

  async updateWebhook(
    webhookId: string,
    userId: string,
    data: Partial<{ url: string; events: string[]; active: boolean }>,
  ): Promise<Webhook | null> {
    const webhook = await this.getWebhookById(webhookId, userId);
    if (!webhook) return null;

    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.url !== undefined) {
      updates.push(`url = $${paramIndex++}`);
      values.push(data.url);
    }
    if (data.events !== undefined) {
      updates.push(`events = $${paramIndex++}`);
      values.push(JSON.stringify(data.events));
    }
    if (data.active !== undefined) {
      updates.push(`active = $${paramIndex++}`);
      values.push(data.active);
    }

    if (updates.length === 0) return webhook;

    values.push(webhookId, userId);
    const result = await this.databaseService.query(
      `UPDATE webhooks SET ${updates.join(', ')}, updated_at = NOW() 
       WHERE id = $${paramIndex++} AND user_id = $${paramIndex} 
       RETURNING *`,
      values,
    );

    if (result.rows.length === 0) return null;
    return {
      ...result.rows[0],
      events: Array.isArray(result.rows[0].events) ? result.rows[0].events : [],
    };
  }

  async deleteWebhook(webhookId: string, userId: string): Promise<boolean> {
    const result = await this.databaseService.query(
      'DELETE FROM webhooks WHERE id = $1 AND user_id = $2',
      [webhookId, userId],
    );
    return (result.rowCount || 0) > 0;
  }

  async testWebhook(webhookId: string, userId: string): Promise<{ success: boolean; message: string }> {
    const webhook = await this.getWebhookById(webhookId, userId);
    if (!webhook) {
      return { success: false, message: 'Webhook not found' };
    }

    // Send test event
    const testPayload = {
      event: 'webhook.test',
      timestamp: new Date().toISOString(),
      data: {
        message: 'This is a test webhook from Nova Stack',
        webhook_id: webhookId,
      },
    };

    try {
      await this.sendWebhook(webhook, testPayload);
      return { success: true, message: 'Test event sent successfully' };
    } catch (error: any) {
      return { success: false, message: `Failed to send test: ${error.message}` };
    }
  }

  // ==================== WEBHOOK DELIVERY ====================

  async trigger(eventName: string, data: any): Promise<void> {
    // Get all active webhooks subscribed to this event
    const result = await this.databaseService.query(
      `SELECT * FROM webhooks WHERE active = true AND events ? $1`,
      [eventName],
    );

    for (const webhook of result.rows) {
      const payload = {
        event: eventName,
        timestamp: new Date().toISOString(),
        data,
      };

      // Queue webhook delivery (in production, use Bull queue)
      this.sendWebhook(webhook, payload).catch((error) => {
        this.logger.error(`Failed to deliver webhook ${webhook.id}: ${error.message}`);
      });
    }
  }

  private async sendWebhook(webhook: any, payload: { event: string; timestamp: string; data: any }): Promise<void> {
    const signature = this.generateSignature(payload, webhook.secret);
    const headers = {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': signature,
      'X-Webhook-Event': payload.event,
      'User-Agent': 'NovaStack-Webhook/1.0',
    };

    const response = await fetch(webhook.url, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30000), // 30s timeout
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    // Update last_triggered_at
    await this.databaseService.query(
      'UPDATE webhooks SET last_triggered_at = NOW() WHERE id = $1',
      [webhook.id],
    );
  }

  private generateSecret(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let secret = 'whsec_';
    for (let i = 0; i < 32; i++) {
      secret += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return secret;
  }

  private generateSignature(payload: object, secret: string): string {
    const crypto = require('crypto');
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(JSON.stringify(payload));
    return hmac.digest('hex');
  }

  // ==================== EVENT HELPERS ====================

  async onMessageCreated(data: { messageId: string; conversationId: string; userId: string; agentId: string }) {
    return this.trigger('message.created', data);
  }

  async onAgentCreated(data: { agentId: string; userId: string; name: string }) {
    return this.trigger('agent.created', data);
  }

  async onAgentUpdated(data: { agentId: string; userId: string; changes: any }) {
    return this.trigger('agent.updated', data);
  }

  async onAgentDeleted(data: { agentId: string; userId: string }) {
    return this.trigger('agent.deleted', data);
  }

  async onConversationStarted(data: { conversationId: string; agentId: string; userId: string }) {
    return this.trigger('conversation.started', data);
  }

  async onConversationEnded(data: { conversationId: string; agentId: string; userId: string }) {
    return this.trigger('conversation.ended', data);
  }

  async onChannelCreated(data: { channelId: string; userId: string; type: string }) {
    return this.trigger('channel.created', data);
  }

  async onSubscriptionCreated(data: { subscriptionId: string; userId: string; plan: string }) {
    return this.trigger('subscription.created', data);
  }

  async onSubscriptionUpdated(data: { subscriptionId: string; userId: string; status: string }) {
    return this.trigger('subscription.updated', data);
  }
}