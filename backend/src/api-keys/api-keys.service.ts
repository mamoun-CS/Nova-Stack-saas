import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DatabaseService } from '../database/database.service';
import * as crypto from 'crypto';

export interface ApiKey {
  id: string;
  user_id: string;
  name: string;
  key_hash: string;
  prefix: string;
  permissions: string[];
  last_used_at: Date | null;
  expires_at: Date | null;
  created_at: Date;
  updated_at: Date;
}

export interface CreateApiKeyDto {
  name: string;
  permissions: string[];
  expires_at?: string;
}

export interface ApiKeyResponse {
  id: string;
  name: string;
  prefix: string;
  permissions: string[];
  expires_at: Date | null;
  last_used_at: Date | null;
  created_at: Date;
}

export const AVAILABLE_PERMISSIONS = [
  'agents:read',
  'agents:write',
  'agents:delete',
  'messages:send',
  'messages:read',
  'conversations:read',
  'channels:read',
  'channels:write',
  'webhooks:read',
  'webhooks:write',
  'analytics:read',
  'billing:read',
];

@Injectable()
export class ApiKeysService {
  private readonly logger = new Logger(ApiKeysService.name);

  constructor(
    private readonly database: DatabaseService,
    private readonly config: ConfigService,
  ) {}

  /**
   * Generate a new API key with hash for storage
   */
  generateKey(): { fullKey: string; prefix: string; hash: string } {
    const rawKey = `ns_${crypto.randomBytes(32).toString('hex')}`;
    const prefix = rawKey.substring(0, 12);
    const hash = crypto.createHash('sha256').update(rawKey).digest('hex');
    
    return {
      fullKey: rawKey,
      prefix,
      hash,
    };
  }

  /**
   * Hash an API key for comparison
   */
  hashKey(key: string): string {
    return crypto.createHash('sha256').update(key).digest('hex');
  }

  /**
   * Validate an API key and return the associated user
   */
  async validateKey(key: string): Promise<{ userId: string; permissions: string[] } | null> {
    const keyHash = this.hashKey(key);
    
    const result = await this.database.query(
      `SELECT user_id, permissions, expires_at 
       FROM api_keys 
       WHERE key_hash = $1 AND (
         expires_at IS NULL OR expires_at > NOW()
       )`,
      [keyHash],
    );

    if (result.rows.length === 0) {
      return null;
    }

    // Update last_used_at
    await this.database.query(
      'UPDATE api_keys SET last_used_at = NOW() WHERE key_hash = $1',
      [keyHash],
    );

    return {
      userId: result.rows[0].user_id,
      permissions: result.rows[0].permissions || [],
    };
  }

  /**
   * Create a new API key for a user
   */
  async create(userId: string, dto: CreateApiKeyDto): Promise<{ key: string; apiKey: ApiKeyResponse }> {
    // Validate permissions
    for (const permission of dto.permissions) {
      if (!AVAILABLE_PERMISSIONS.includes(permission)) {
        throw new BadRequestException(`Invalid permission: ${permission}`);
      }
    }

    const { fullKey, prefix, hash } = this.generateKey();

    const result = await this.database.query(
      `INSERT INTO api_keys (user_id, name, key_hash, prefix, permissions, expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, user_id, name, prefix, permissions, expires_at, last_used_at, created_at, updated_at`,
      [
        userId,
        dto.name,
        hash,
        prefix,
        JSON.stringify(dto.permissions),
        dto.expires_at || null,
      ],
    );

    const apiKey = result.rows[0];
    
    return {
      key: fullKey,
      apiKey: {
        id: apiKey.id,
        name: apiKey.name,
        prefix: apiKey.prefix,
        permissions: apiKey.permissions || [],
        expires_at: apiKey.expires_at,
        last_used_at: apiKey.last_used_at,
        created_at: apiKey.created_at,
      },
    };
  }

  /**
   * List all API keys for a user
   */
  async findAll(userId: string): Promise<ApiKeyResponse[]> {
    const result = await this.database.query(
      `SELECT id, name, prefix, permissions, expires_at, last_used_at, created_at
       FROM api_keys 
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [userId],
    );

    return result.rows.map((key) => ({
      id: key.id,
      name: key.name,
      prefix: key.prefix,
      permissions: key.permissions || [],
      expires_at: key.expires_at,
      last_used_at: key.last_used_at,
      created_at: key.created_at,
    }));
  }

  /**
   * Get a single API key by ID
   */
  async findOne(userId: string, id: string): Promise<ApiKeyResponse> {
    const result = await this.database.query(
      `SELECT id, name, prefix, permissions, expires_at, last_used_at, created_at
       FROM api_keys 
       WHERE user_id = $1 AND id = $2`,
      [userId, id],
    );

    if (result.rows.length === 0) {
      throw new NotFoundException('API key not found');
    }

    const key = result.rows[0];
    return {
      id: key.id,
      name: key.name,
      prefix: key.prefix,
      permissions: key.permissions || [],
      expires_at: key.expires_at,
      last_used_at: key.last_used_at,
      created_at: key.created_at,
    };
  }

  /**
   * Update an API key
   */
  async update(userId: string, id: string, dto: Partial<CreateApiKeyDto>): Promise<ApiKeyResponse> {
    // Validate permissions if provided
    if (dto.permissions) {
      for (const permission of dto.permissions) {
        if (!AVAILABLE_PERMISSIONS.includes(permission)) {
          throw new BadRequestException(`Invalid permission: ${permission}`);
        }
      }
    }

    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (dto.name) {
      updates.push(`name = $${paramIndex++}`);
      values.push(dto.name);
    }

    if (dto.permissions) {
      updates.push(`permissions = $${paramIndex++}`);
      values.push(JSON.stringify(dto.permissions));
    }

    if (dto.expires_at !== undefined) {
      updates.push(`expires_at = $${paramIndex++}`);
      values.push(dto.expires_at);
    }

    if (updates.length === 0) {
      return this.findOne(userId, id);
    }

    updates.push(`updated_at = NOW()`);
    values.push(userId, id);

    const result = await this.database.query(
      `UPDATE api_keys 
       SET ${updates.join(', ')}
       WHERE user_id = $${paramIndex++} AND id = $${paramIndex}
       RETURNING id, name, prefix, permissions, expires_at, last_used_at, created_at`,
      values,
    );

    if (result.rows.length === 0) {
      throw new NotFoundException('API key not found');
    }

    const key = result.rows[0];
    return {
      id: key.id,
      name: key.name,
      prefix: key.prefix,
      permissions: key.permissions || [],
      expires_at: key.expires_at,
      last_used_at: key.last_used_at,
      created_at: key.created_at,
    };
  }

  /**
   * Delete an API key
   */
  async delete(userId: string, id: string): Promise<void> {
    const result = await this.database.query(
      'DELETE FROM api_keys WHERE user_id = $1 AND id = $2 RETURNING id',
      [userId, id],
    );

    if (result.rows.length === 0) {
      throw new NotFoundException('API key not found');
    }
  }
}