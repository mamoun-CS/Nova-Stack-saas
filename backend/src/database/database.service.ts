import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Pool, PoolClient, QueryResult } from 'pg';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool: Pool;

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    const databaseUrl = this.configService.get<string>('DATABASE_URL');
    
    // Parse the database URL to get connection options
    // Format: postgresql://postgres:password@localhost:5433/novastack
    const match = databaseUrl.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);
    
    if (match) {
      const [, user, password, host, port, database] = match;
      this.pool = new Pool({
        user,
        password,
        host,
        port: parseInt(port, 10),
        database,
        max: 20,
        idleTimeoutMillis: 30000,
        connectionTimeoutMillis: 2000,
      });
    } else {
      throw new Error('Invalid DATABASE_URL format');
    }
  }

  async onModuleDestroy() {
    if (this.pool) {
      await this.pool.end();
    }
  }

  /**
   * Execute a query with parameters
   */
  async query<T = any>(
    text: string,
    params?: any[],
  ): Promise<QueryResult<T>> {
    return this.pool.query<T>(text, params);
  }

  /**
   * Get a client from the pool for transaction
   */
  async getClient(): Promise<PoolClient> {
    return this.pool.connect();
  }

  /**
   * Execute a transaction
   */
  async transaction<T>(
    callback: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    const client = await this.getClient();
    try {
      await client.query('BEGIN');
      const result = await callback(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // ==================== User Methods ====================

  async findUserByEmail(email: string) {
    const result = await this.query(
      'SELECT id, email, password_hash, name, role, created_at FROM users WHERE email = $1',
      [email],
    );
    return result.rows[0] || null;
  }

  async findUserById(id: string) {
    const result = await this.query(
      'SELECT id, email, name, phone, avatar_url, role, two_factor_enabled, created_at, updated_at FROM users WHERE id = $1',
      [id],
    );
    return result.rows[0] || null;
  }

  async createUser(email: string, passwordHash: string, name?: string) {
    const result = await this.query(
      'INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id, email, name, role, created_at, updated_at',
      [email, passwordHash, name || null],
    );
    return result.rows[0];
  }

  async updateUser(id: string, data: { name?: string; email?: string; phone?: string; avatar_url?: string }) {
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      updates.push(`name = ${paramIndex++}`);
      values.push(data.name);
    }
    if (data.email !== undefined) {
      updates.push(`email = ${paramIndex++}`);
      values.push(data.email);
    }
    if (data.phone !== undefined) {
      updates.push(`phone = ${paramIndex++}`);
      values.push(data.phone);
    }
    if (data.avatar_url !== undefined) {
      updates.push(`avatar_url = ${paramIndex++}`);
      values.push(data.avatar_url);
    }

    if (updates.length === 0) {
      return this.findUserById(id);
    }

    updates.push(`updated_at = NOW()`);
    values.push(id);

    const result = await this.query(
      `UPDATE users SET ${updates.join(', ')} WHERE id = ${paramIndex} RETURNING id, email, name, phone, avatar_url, role, two_factor_enabled, created_at, updated_at`,
      values,
    );
    return result.rows[0];
  }

  async updateUserPassword(id: string, passwordHash: string) {
    const result = await this.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2 RETURNING id, email, name, role',
      [passwordHash, id],
    );
    return result.rows[0];
  }

  async verifyUserPassword(id: string): Promise<string | null> {
    const result = await this.query(
      'SELECT password_hash FROM users WHERE id = $1',
      [id],
    );
    return result.rows[0]?.password_hash || null;
  }

  // ==================== Agent Methods ====================

  async findAllAgents(userId: string) {
    const result = await this.query(
      'SELECT * FROM agents WHERE user_id = $1 ORDER BY created_at DESC',
      [userId],
    );
    return result.rows;
  }

  async findDemoAgents() {
    // Get demo agents (role = 'admin' users' agents for testing)
    const result = await this.query(
      `SELECT a.* FROM agents a
       JOIN users u ON a.user_id = u.id
       WHERE u.role = 'admin'
       ORDER BY a.created_at DESC`,
    );
    return result.rows;
  }

  async findAgentById(id: string) {
    const result = await this.query('SELECT * FROM agents WHERE id = $1', [id]);
    return result.rows[0] || null;
  }

  async createAgent(data: {
    userId: string;
    name: string;
    description?: string;
    purpose?: string;
    systemPrompt?: string;
    provider: string;
    modelId: string;
    config?: Record<string, any>;
    token?: string;
  }) {
    const result = await this.query(
      `INSERT INTO agents (user_id, name, description, purpose, system_prompt, provider, model_id, config, token)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [
        data.userId,
        data.name,
        data.description || null,
        data.purpose || null,
        data.systemPrompt || null,
        data.provider,
        data.modelId,
        JSON.stringify(data.config || {}),
        data.token || null,
      ],
    );
    return result.rows[0];
  }

  async updateAgent(
    id: string,
    data: {
      name?: string;
      description?: string;
      purpose?: string;
      systemPrompt?: string;
      provider?: string;
      modelId?: string;
      config?: Record<string, any>;
      token?: string;
    },
  ) {
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      updates.push(`name = $${paramIndex++}`);
      values.push(data.name);
    }
    if (data.description !== undefined) {
      updates.push(`description = $${paramIndex++}`);
      values.push(data.description);
    }
    if (data.purpose !== undefined) {
      updates.push(`purpose = $${paramIndex++}`);
      values.push(data.purpose);
    }
    if (data.systemPrompt !== undefined) {
      updates.push(`system_prompt = $${paramIndex++}`);
      values.push(data.systemPrompt);
    }
    if (data.provider !== undefined) {
      updates.push(`provider = $${paramIndex++}`);
      values.push(data.provider);
    }
    if (data.modelId !== undefined) {
      updates.push(`model_id = $${paramIndex++}`);
      values.push(data.modelId);
    }
    if (data.config !== undefined) {
      updates.push(`config = $${paramIndex++}::jsonb`);
      values.push(JSON.stringify(data.config));
    }
    if (data.token !== undefined) {
      updates.push(`token = $${paramIndex++}`);
      values.push(data.token);
    }

    if (updates.length === 0) {
      return this.findAgentById(id);
    }

    values.push(id);
    const result = await this.query(
      `UPDATE agents SET ${updates.join(', ')} WHERE id = $${paramIndex} RETURNING *`,
      values,
    );
    return result.rows[0];
  }

  async deleteAgent(id: string) {
    await this.query('DELETE FROM agents WHERE id = $1', [id]);
  }

  // ==================== Channel Methods ====================

  async findAllChannels() {
    const result = await this.query(
      'SELECT * FROM channels ORDER BY name ASC',
    );
    return result.rows;
  }

  async findChannelById(id: string) {
    const result = await this.query('SELECT * FROM channels WHERE id = $1', [
      id,
    ]);
    return result.rows[0] || null;
  }

  async createChannel(data: {
    name: string;
    type: string;
    config?: Record<string, any>;
    enabled?: boolean;
  }) {
    const result = await this.query(
      'INSERT INTO channels (name, type, config, enabled) VALUES ($1, $2, $3, $4) RETURNING *',
      [data.name, data.type, JSON.stringify(data.config || {}), data.enabled ?? true],
    );
    return result.rows[0];
  }

  async updateChannel(
    id: string,
    data: { name?: string; config?: Record<string, any>; enabled?: boolean },
  ) {
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.name !== undefined) {
      updates.push(`name = ${paramIndex++}`);
      values.push(data.name);
    }
    if (data.config !== undefined) {
      updates.push(`config = ${paramIndex++}`);
      values.push(JSON.stringify(data.config));
    }
    if (data.enabled !== undefined) {
      updates.push(`enabled = ${paramIndex++}`);
      values.push(data.enabled);
    }

    if (updates.length === 0) {
      return this.findChannelById(id);
    }

    values.push(id);
    const result = await this.query(
      `UPDATE channels SET ${updates.join(', ')} WHERE id = ${paramIndex} RETURNING *`,
      values,
    );
    return result.rows[0];
  }

  // ==================== Conversation Methods ====================

  async findConversationById(id: string) {
    const result = await this.query(
      `SELECT c.*, 
              a.id as agent_id, a.name as agent_name, a.description as agent_description,
              ch.id as channel_id, ch.name as channel_name, ch.type as channel_type,
              u.id as user_id, u.email as user_email
       FROM conversations c
       JOIN agents a ON c.agent_id = a.id
       JOIN channels ch ON c.channel_id = ch.id
       JOIN users u ON c.user_id = u.id
       WHERE c.id = $1`,
      [id],
    );
    if (!result.rows[0]) return null;

    const row = result.rows[0];
    return {
      id: row.id,
      agentId: row.agent_id,
      channelId: row.channel_id,
      userId: row.user_id,
      createdAt: row.created_at,
      agent: {
        id: row.agent_id,
        name: row.agent_name,
        description: row.agent_description,
      },
      channel: {
        id: row.channel_id,
        name: row.channel_name,
        type: row.channel_type,
      },
      user: {
        id: row.user_id,
        email: row.user_email,
      },
    };
  }

  async findConversationsByUser(userId: string) {
    const result = await this.query(
      `SELECT c.*, 
              a.id as agent_id, a.name as agent_name, a.description as agent_description,
              ch.id as channel_id, ch.name as channel_name, ch.type as channel_type,
              (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) as message_count
       FROM conversations c
       JOIN agents a ON c.agent_id = a.id
       JOIN channels ch ON c.channel_id = ch.id
       WHERE c.user_id = $1
       ORDER BY c.created_at DESC`,
      [userId],
    );

    return result.rows.map((row) => ({
      id: row.id,
      agentId: row.agent_id,
      channelId: row.channel_id,
      userId: row.user_id,
      createdAt: row.created_at,
      agent: {
        id: row.agent_id,
        name: row.agent_name,
        description: row.agent_description,
      },
      channel: {
        id: row.channel_id,
        name: row.channel_name,
        type: row.channel_type,
      },
      _count: {
        messages: parseInt(row.message_count, 10),
      },
    }));
  }

  async findConversationByAgentAndChannel(
    agentId: string,
    channelId: string,
    userId: string,
  ) {
    const result = await this.query(
      `SELECT * FROM conversations 
       WHERE agent_id = $1 AND channel_id = $2 AND user_id = $3
       ORDER BY created_at DESC
       LIMIT 1`,
      [agentId, channelId, userId],
    );
    return result.rows[0] || null;
  }

  async createConversation(agentId: string, channelId: string, userId: string) {
    const result = await this.query(
      `INSERT INTO conversations (agent_id, channel_id, user_id) 
       VALUES ($1, $2, $3) 
       RETURNING *`,
      [agentId, channelId, userId],
    );
    return result.rows[0];
  }

  // ==================== Message Methods ====================

  async findMessagesByConversation(conversationId: string) {
    const result = await this.query(
      `SELECT id, input_text, output_text, tokens_used, latency_ms, metadata, created_at
       FROM messages 
       WHERE conversation_id = $1 
       ORDER BY created_at ASC`,
      [conversationId],
    );
    return result.rows.map((row) => ({
      id: row.id,
      inputText: row.input_text,
      outputText: row.output_text,
      tokensUsed: row.tokens_used,
      latencyMs: row.latency_ms,
      metadata: row.metadata,
      createdAt: row.created_at,
    }));
  }

  async findRecentMessages(conversationId: string, limit: number = 10) {
    const result = await this.query(
      `SELECT * FROM messages 
       WHERE conversation_id = $1 
       ORDER BY created_at ASC
       LIMIT $2`,
      [conversationId, limit],
    );
    return result.rows;
  }

  async createMessage(data: {
    agentId: string;
    channelId: string;
    userId: string;
    conversationId: string;
    role: string;
    inputText: string;
    outputText: string;
    tokensUsed?: number;
    latencyMs: number;
    metadata?: Record<string, any>;
  }) {
    const result = await this.query(
      `INSERT INTO messages (agent_id, channel_id, user_id, conversation_id, role, input_text, output_text, tokens_used, latency_ms, metadata)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
       RETURNING *`,
      [
        data.agentId,
        data.channelId,
        data.userId,
        data.conversationId,
        data.role,
        data.inputText,
        data.outputText,
        data.tokensUsed || null,
        data.latencyMs,
        JSON.stringify(data.metadata || {}),
      ],
    );
    return result.rows[0];
  }

  // ==================== Model Methods ====================

  async findModelsByProvider(provider: string) {
    const result = await this.query(
      'SELECT * FROM models WHERE provider = $1',
      [provider],
    );
    return result.rows;
  }

  async upsertModel(data: { name: string; provider: string; metadata: Record<string, any> }) {
    const result = await this.query(
      `INSERT INTO models (name, provider, metadata)
       VALUES ($1, $2, $3)
       ON CONFLICT (name, provider)
       DO UPDATE SET metadata = EXCLUDED.metadata
       RETURNING *`,
      [data.name, data.provider, JSON.stringify(data.metadata)],
    );
    return result.rows[0];
  }

  // ==================== Refresh Token Methods ====================

  /**
   * Create a new refresh token for a user
   */
  async createRefreshToken(userId: string, token: string, expiresAt: Date) {
    const result = await this.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at)
       VALUES ($1, $2, $3)
       RETURNING id, user_id, token, expires_at, revoked, created_at`,
      [userId, token, expiresAt],
    );
    return result.rows[0];
  }

  /**
   * Find a valid (non-revoked, not expired) refresh token
   */
  async findValidRefreshToken(token: string) {
    const result = await this.query(
      `SELECT id, user_id, token, expires_at, revoked, created_at
       FROM refresh_tokens
       WHERE token = $1 AND revoked = false AND expires_at > NOW()`,
      [token],
    );
    return result.rows[0] || null;
  }

  /**
   * Find refresh token by token string (doesn't check validity)
   */
  async findRefreshTokenByToken(token: string) {
    const result = await this.query(
      `SELECT id, user_id, token, expires_at, revoked, created_at
       FROM refresh_tokens
       WHERE token = $1`,
      [token],
    );
    return result.rows[0] || null;
  }

  /**
   * Revoke a refresh token (for logout or token rotation)
   */
  async revokeRefreshToken(token: string) {
    const result = await this.query(
      `UPDATE refresh_tokens
       SET revoked = true
       WHERE token = $1
       RETURNING id`,
      [token],
    );
    return result.rows[0];
  }

  /**
   * Revoke all refresh tokens for a user (for complete logout)
   */
  async revokeAllUserRefreshTokens(userId: string) {
    const result = await this.query(
      `UPDATE refresh_tokens
       SET revoked = true
       WHERE user_id = $1 AND revoked = false
       RETURNING id`,
      [userId],
    );
    return result.rows;
  }

  /**
   * Clean up expired refresh tokens (can be called periodically)
   */
  async cleanupExpiredRefreshTokens() {
    const result = await this.query(
      `DELETE FROM refresh_tokens
       WHERE expires_at < NOW() AND revoked = true
       RETURNING id`,
    );
    return result.rows;
  }

  // ==================== Email Verification Methods ====================

  /**
   * Create a new email verification token
   */
  async createEmailVerification(userId: string, token: string) {
    const result = await this.query(
      `INSERT INTO email_verifications (user_id, token)
       VALUES ($1, $2)
       RETURNING id, user_id, token, created_at, expires_at`,
      [userId, token],
    );
    return result.rows[0];
  }

  /**
   * Find a valid (non-used, not expired) email verification token
   */
  async findValidEmailVerification(token: string) {
    const result = await this.query(
      `SELECT id, user_id, token, created_at, expires_at
       FROM email_verifications
       WHERE token = $1 AND used = false AND expires_at > NOW()`,
      [token],
    );
    return result.rows[0] || null;
  }

  /**
   * Mark an email verification token as used
   */
  async markEmailVerificationUsed(id: string) {
    const result = await this.query(
      `UPDATE email_verifications
       SET used = true
       WHERE id = $1
       RETURNING id, user_id, token`,
      [id],
    );
    return result.rows[0];
  }

  /**
   * Find existing verification token for a user (to resend)
   */
  async findActiveEmailVerification(userId: string) {
    const result = await this.query(
      `SELECT id, user_id, token, created_at, expires_at
       FROM email_verifications
       WHERE user_id = $1 AND used = false AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId],
    );
    return result.rows[0] || null;
  }

  // ==================== Password Reset Methods ====================

  /**
   * Create a new password reset token
   */
  async createPasswordReset(userId: string, token: string) {
    const result = await this.query(
      `INSERT INTO password_resets (user_id, token)
       VALUES ($1, $2)
       RETURNING id, user_id, token, created_at, expires_at`,
      [userId, token],
    );
    return result.rows[0];
  }

  /**
   * Find a valid (non-used, not expired) password reset token
   */
  async findValidPasswordReset(token: string) {
    const result = await this.query(
      `SELECT id, user_id, token, created_at, expires_at
       FROM password_resets
       WHERE token = $1 AND used = false AND expires_at > NOW()`,
      [token],
    );
    return result.rows[0] || null;
  }

  /**
   * Mark a password reset token as used
   */
  async markPasswordResetUsed(id: string) {
    const result = await this.query(
      `UPDATE password_resets
       SET used = true
       WHERE id = $1
       RETURNING id, user_id, token`,
      [id],
    );
    return result.rows[0];
  }

  /**
   * Find existing password reset token for a user
   */
  async findActivePasswordReset(userId: string) {
    const result = await this.query(
      `SELECT id, user_id, token, created_at, expires_at
       FROM password_resets
       WHERE user_id = $1 AND used = false AND expires_at > NOW()
       ORDER BY created_at DESC
       LIMIT 1`,
      [userId],
    );
    return result.rows[0] || null;
  }

  /**
   * Get user by ID with email verification status (for resending verification)
   */
  async findUserWithVerificationStatus(userId: string) {
    const result = await this.query(
      `SELECT id, email, name, email_verified, created_at 
       FROM users 
       WHERE id = $1`,
      [userId],
    );
    return result.rows[0] || null;
  }

  /**
   * Mark user email as verified
   */
  async markUserEmailVerified(userId: string) {
    const result = await this.query(
      `UPDATE users 
       SET email_verified = true, updated_at = NOW() 
       WHERE id = $1 
       RETURNING id, email, name, email_verified`,
      [userId],
    );
    return result.rows[0];
  }
}
