import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  Req,
} from '@nestjs/common';
import { WebhookService } from './webhook.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('webhooks')
@UseGuards(JwtAuthGuard)
export class WebhooksController {
  constructor(private readonly webhookService: WebhookService) {}

  // GET /api/webhooks - List user's webhooks
  @Get()
  async getWebhooks(@Req() req: any) {
    const userId = req.user.id;
    const webhooks = await this.webhookService.getUserWebhooks(userId);
    // Return without secret for security
    return webhooks.map((w) => ({
      ...w,
      secret: w.secret ? `${w.secret.substring(0, 10)}...` : null,
    }));
  }

  // POST /api/webhooks - Create a new webhook
  @Post()
  async createWebhook(
    @Req() req: any,
    @Body() body: { url: string; events: string[] },
  ) {
    if (!body.url || !body.events || body.events.length === 0) {
      return { error: 'URL and at least one event are required' };
    }

    // Validate URL format
    try {
      new URL(body.url);
    } catch {
      return { error: 'Invalid URL format' };
    }

    const webhook = await this.webhookService.createWebhook({
      userId: req.user.id,
      url: body.url,
      events: body.events,
    });

    // Return the secret only once
    return {
      id: webhook.id,
      url: webhook.url,
      events: webhook.events,
      active: webhook.active,
      created_at: webhook.created_at,
      secret: webhook.secret, // Only shown at creation
    };
  }

  // PATCH /api/webhooks/:id - Update a webhook
  @Patch(':id')
  async updateWebhook(
    @Req() req: any,
    @Param('id') webhookId: string,
    @Body() body: { url?: string; events?: string[]; active?: boolean },
  ) {
    const webhook = await this.webhookService.updateWebhook(
      webhookId,
      req.user.id,
      body,
    );

    if (!webhook) {
      return { error: 'Webhook not found' };
    }

    return {
      ...webhook,
      secret: webhook.secret ? `${webhook.secret.substring(0, 10)}...` : null,
    };
  }

  // DELETE /api/webhooks/:id - Delete a webhook
  @Delete(':id')
  async deleteWebhook(@Req() req: any, @Param('id') webhookId: string) {
    const deleted = await this.webhookService.deleteWebhook(
      webhookId,
      req.user.id,
    );

    if (!deleted) {
      return { error: 'Webhook not found' };
    }

    return { success: true };
  }

  // POST /api/webhooks/:id/test - Send test event
  @Post(':id/test')
  async testWebhook(@Req() req: any, @Param('id') webhookId: string) {
    const result = await this.webhookService.testWebhook(
      webhookId,
      req.user.id,
    );

    return result;
  }
}