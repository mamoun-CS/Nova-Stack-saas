import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id?: string;
  old_values?: Record<string, any>;
  new_values?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  created_at: Date;
}

export interface CreateAuditLogDto {
  userId: string;
  action: string;
  entityType: string;
  entityId?: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuditLogsService {
  constructor(private readonly database: DatabaseService) {}

  async create(dto: CreateAuditLogDto): Promise<AuditLog> {
    const result = await this.database.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [
        dto.userId,
        dto.action,
        dto.entityType,
        dto.entityId || null,
        dto.oldValues ? JSON.stringify(dto.oldValues) : null,
        dto.newValues ? JSON.stringify(dto.newValues) : null,
        dto.ipAddress || null,
        dto.userAgent || null,
      ],
    );
    return result.rows[0];
  }

  async findAll(userId?: string, options?: {
    action?: string;
    entityType?: string;
    startDate?: Date;
    endDate?: Date;
    limit?: number;
    offset?: number;
  }): Promise<AuditLog[]> {
    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (userId) {
      conditions.push(`user_id = $${paramIndex++}`);
      params.push(userId);
    }

    if (options?.action) {
      conditions.push(`action = $${paramIndex++}`);
      params.push(options.action);
    }

    if (options?.entityType) {
      conditions.push(`entity_type = $${paramIndex++}`);
      params.push(options.entityType);
    }

    if (options?.startDate) {
      conditions.push(`created_at >= $${paramIndex++}`);
      params.push(options.startDate);
    }

    if (options?.endDate) {
      conditions.push(`created_at <= $${paramIndex++}`);
      params.push(options.endDate);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const limit = options?.limit || 50;
    const offset = options?.offset || 0;

    const result = await this.database.query(
      `SELECT * FROM audit_logs ${whereClause} ORDER BY created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex}`,
      [...params, limit, offset],
    );

    return result.rows;
  }

  async findByEntity(entityType: string, entityId: string): Promise<AuditLog[]> {
    const result = await this.database.query(
      `SELECT * FROM audit_logs WHERE entity_type = $1 AND entity_id = $2 ORDER BY created_at DESC`,
      [entityType, entityId],
    );
    return result.rows;
  }

  // Common audit actions
  static readonly ACTIONS = {
    // Auth actions
    LOGIN: 'auth.login',
    LOGOUT: 'auth.logout',
    LOGIN_FAILED: 'auth.login_failed',
    PASSWORD_CHANGED: 'auth.password_changed',
    PASSWORD_RESET: 'auth.password_reset',
    
    // User actions
    USER_CREATED: 'user.created',
    USER_UPDATED: 'user.updated',
    USER_DELETED: 'user.deleted',
    
    // Agent actions
    AGENT_CREATED: 'agent.created',
    AGENT_UPDATED: 'agent.updated',
    AGENT_DELETED: 'agent.deleted',
    
    // Channel actions
    CHANNEL_CREATED: 'channel.created',
    CHANNEL_UPDATED: 'channel.updated',
    CHANNEL_DELETED: 'channel.deleted',
    CHANNEL_ENABLED: 'channel.enabled',
    CHANNEL_DISABLED: 'channel.disabled',
    
    // Subscription actions
    SUBSCRIPTION_CREATED: 'subscription.created',
    SUBSCRIPTION_UPDATED: 'subscription.updated',
    SUBSCRIPTION_CANCELLED: 'subscription.cancelled',
    SUBSCRIPTION_FAILED: 'subscription.failed',
    
    // API Key actions
    API_KEY_CREATED: 'api_key.created',
    API_KEY_REVOKED: 'api_key.revoked',
    
    // Webhook actions
    WEBHOOK_CREATED: 'webhook.created',
    WEBHOOK_UPDATED: 'webhook.updated',
    WEBHOOK_DELETED: 'webhook.deleted',
    WEBHOOK_TRIGGERED: 'webhook.triggered',
    
    // Organization actions
    ORGANIZATION_CREATED: 'organization.created',
    ORGANIZATION_UPDATED: 'organization.updated',
    MEMBER_ADDED: 'organization.member_added',
    MEMBER_REMOVED: 'organization.member_removed',
    MEMBER_ROLE_CHANGED: 'organization.member_role_changed',
    
    // 2FA actions
    TWO_FA_ENABLED: '2fa.enabled',
    TWO_FA_DISABLED: '2fa.disabled',
  };
}
