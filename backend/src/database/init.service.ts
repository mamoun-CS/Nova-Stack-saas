import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DatabaseService } from './database.service';

@Injectable()
export class DatabaseInitService implements OnModuleInit {
  private readonly logger = new Logger(DatabaseInitService.name);

  constructor(private readonly database: DatabaseService) {}

  async onModuleInit() {
    await this.initializeDatabase();
  }

  private async initializeDatabase() {
    this.logger.log('Initializing database tables...');

    try {
      // Enable UUID extension (use IF NOT EXISTS to handle existing)
      try {
        await this.database.query(`
          CREATE EXTENSION IF NOT EXISTS "uuid-ossp"
        `);
      } catch (e) {
        // Extension might already exist, ignore error
      }
      this.logger.log('UUID extension enabled');

      // Create users table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS users (
          id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          email       VARCHAR(255) UNIQUE NOT NULL,
          password_hash VARCHAR(255) NOT NULL,
          name        VARCHAR(255),
          phone       VARCHAR(20),
          avatar_url  VARCHAR(500),
          role        VARCHAR(50) NOT NULL DEFAULT 'user',
          two_factor_enabled BOOLEAN DEFAULT FALSE,
          created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Users table created');

      // Add new columns to users table if they don't exist (for existing databases)
      try {
        await this.database.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20)`);
        await this.database.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url VARCHAR(500)`);
        await this.database.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN DEFAULT FALSE`);
        await this.database.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS two_factor_secret VARCHAR(255)`);
        await this.database.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS two_factor_backup_codes TEXT[]`);
        await this.database.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW()`);
      } catch (e) {
        // Columns may already exist, ignore
      }

      // Create agents table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS agents (
          id            UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name          VARCHAR(255) NOT NULL,
          description   TEXT,
          purpose       TEXT,
          system_prompt TEXT,
          provider      VARCHAR(100) NOT NULL DEFAULT 'openrouter',
          model_id      VARCHAR(255) NOT NULL,
          config        JSONB NOT NULL DEFAULT '{}',
          token         VARCHAR(255),
          created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Agents table created');

      // Create models table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS models (
          id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          name        VARCHAR(255) NOT NULL,
          provider    VARCHAR(100) NOT NULL,
          metadata    JSONB NOT NULL DEFAULT '{}',
          created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE(name, provider)
        )
      `);
      this.logger.log('Models table created');

      // Create channels table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS channels (
          id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          name        VARCHAR(255) NOT NULL,
          type        VARCHAR(100) NOT NULL,
          config      JSONB NOT NULL DEFAULT '{}',
          enabled     BOOLEAN NOT NULL DEFAULT true,
          created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Channels table created');

      // Create conversations table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS conversations (
          id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          agent_id    UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
          channel_id  UUID NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
          external_id VARCHAR(255),
          user_id     UUID NOT NULL REFERENCES users(id),
          created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Conversations table created');

      // Create messages table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS messages (
          id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          agent_id        UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
          channel_id      UUID NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
          user_id         UUID NOT NULL REFERENCES users(id),
          conversation_id UUID NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
          role            VARCHAR(50) NOT NULL DEFAULT 'assistant',
          input_text      TEXT NOT NULL,
          output_text     TEXT NOT NULL,
          tokens_used     INTEGER,
          latency_ms      INTEGER,
          metadata        JSONB,
          created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Messages table created');

      // Create refresh_tokens table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS refresh_tokens (
          id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token       VARCHAR(500) UNIQUE NOT NULL,
          expires_at  TIMESTAMPTZ NOT NULL,
          revoked     BOOLEAN NOT NULL DEFAULT false,
          created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Refresh tokens table created');

      // Create email_verification table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS email_verification (
          id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token       VARCHAR(500) UNIQUE NOT NULL,
          expires_at  TIMESTAMPTZ NOT NULL,
          used        BOOLEAN NOT NULL DEFAULT false,
          created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Email verification table created');

      // Create password_reset table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS password_reset (
          id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          token       VARCHAR(500) UNIQUE NOT NULL,
          expires_at  TIMESTAMPTZ NOT NULL,
          used        BOOLEAN NOT NULL DEFAULT false,
          created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Password reset table created');

      // Create plans table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS plans (
          id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          name            VARCHAR(100) NOT NULL,
          stripe_price_id VARCHAR(255) UNIQUE NOT NULL,
          stripe_product_id VARCHAR(255),
          features        JSONB NOT NULL DEFAULT '[]',
          price           INTEGER NOT NULL,
          currency        VARCHAR(10) NOT NULL DEFAULT 'usd',
          interval        VARCHAR(20) NOT NULL DEFAULT 'month',
          limits          JSONB NOT NULL DEFAULT '{}',
          is_active       BOOLEAN NOT NULL DEFAULT true,
          created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Plans table created');

      // Create subscriptions table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS subscriptions (
          id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id                 UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          plan_id                 UUID NOT NULL REFERENCES plans(id),
          stripe_subscription_id  VARCHAR(255) UNIQUE NOT NULL,
          stripe_customer_id      VARCHAR(255),
          status                  VARCHAR(50) NOT NULL DEFAULT 'inactive',
          current_period_start    TIMESTAMPTZ,
          current_period_end      TIMESTAMPTZ,
          cancel_at_period_end    BOOLEAN NOT NULL DEFAULT false,
          canceled_at             TIMESTAMPTZ,
          trial_start             TIMESTAMPTZ,
          trial_end               TIMESTAMPTZ,
          created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Subscriptions table created');

      // Create invoices table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS invoices (
          id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          subscription_id     UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
          stripe_invoice_id   VARCHAR(255) UNIQUE NOT NULL,
          stripe_invoice_url  VARCHAR(500),
          amount              INTEGER NOT NULL,
          currency            VARCHAR(10) NOT NULL DEFAULT 'usd',
          status              VARCHAR(50) NOT NULL DEFAULT 'draft',
          paid_at             TIMESTAMPTZ,
          due_date            TIMESTAMPTZ,
          period_start       TIMESTAMPTZ,
          period_end         TIMESTAMPTZ,
          created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Invoices table created');

      // Create usage table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS usage (
          id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          agent_id        UUID REFERENCES agents(id) ON DELETE CASCADE,
          plan_id         UUID REFERENCES plans(id),
          date            DATE NOT NULL DEFAULT CURRENT_DATE,
          messages_count  INTEGER NOT NULL DEFAULT 0,
          tokens_used     INTEGER NOT NULL DEFAULT 0,
          api_calls       INTEGER NOT NULL DEFAULT 0,
          created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE(user_id, agent_id, date)
        )
      `);
      this.logger.log('Usage table created');

      // Create webhooks table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS webhooks (
          id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          url             VARCHAR(500) NOT NULL,
          events          JSONB NOT NULL DEFAULT '[]',
          secret          VARCHAR(255) NOT NULL,
          active          BOOLEAN NOT NULL DEFAULT true,
          created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          last_triggered_at TIMESTAMPTZ
        )
      `);
      this.logger.log('Webhooks table created');

      // Create api_keys table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS api_keys (
          id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          name            VARCHAR(255) NOT NULL,
          key_hash        VARCHAR(255) NOT NULL,
          prefix          VARCHAR(20) NOT NULL,
          permissions     JSONB NOT NULL DEFAULT '[]',
          last_used_at    TIMESTAMPTZ,
          expires_at      TIMESTAMPTZ,
          created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('API Keys table created');

      // Add satisfaction_rating and response_time to messages
      try {
        await this.database.query(`ALTER TABLE messages ADD COLUMN IF NOT EXISTS satisfaction_rating INTEGER`);
        await this.database.query(`ALTER TABLE messages ADD COLUMN IF NOT EXISTS response_time_ms INTEGER`);
      } catch (e) {
        // Columns may already exist
      }
      this.logger.log('Messages table updated with analytics fields');

      // Create organizations table (for multi-tenancy)
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS organizations (
          id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          name        VARCHAR(255) NOT NULL,
          slug        VARCHAR(100) UNIQUE NOT NULL,
          owner_id    UUID NOT NULL REFERENCES users(id),
          settings    JSONB DEFAULT '{}',
          created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Organizations table created');

      // Create organization_members table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS organization_members (
          id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
          user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          role            VARCHAR(50) NOT NULL DEFAULT 'member',
          invited_by      UUID REFERENCES users(id),
          joined_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE(organization_id, user_id)
        )
      `);
      this.logger.log('Organization Members table created');

      // Create audit_logs table
      await this.database.query(`
        CREATE TABLE IF NOT EXISTS audit_logs (
          id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
          user_id    UUID REFERENCES users(id) ON DELETE SET NULL,
          action     VARCHAR(100) NOT NULL,
          entity_type VARCHAR(100),
          entity_id  UUID,
          old_values JSONB,
          new_values JSONB,
          ip_address VARCHAR(45),
          user_agent TEXT,
          created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `);
      this.logger.log('Audit Logs table created');

      // Add organization_id to agents table
      try {
        await this.database.query(`ALTER TABLE agents ADD COLUMN IF NOT EXISTS organization_id UUID REFERENCES organizations(id)`);
      } catch (e) {
        // Column may already exist
      }

      // Seed default plans
      await this.seedDefaultPlans();

      // Create indexes (with try-catch to handle existing indexes)
      const indexes = [
        'CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)',
        'CREATE INDEX IF NOT EXISTS idx_agents_user_id ON agents(user_id)',
        'CREATE INDEX IF NOT EXISTS idx_models_provider ON models(provider)',
        'CREATE INDEX IF NOT EXISTS idx_conversations_agent_id ON conversations(agent_id)',
        'CREATE INDEX IF NOT EXISTS idx_conversations_channel_id ON conversations(channel_id)',
        'CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id)',
        'CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id)',
        'CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id)',
        'CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token)',
        'CREATE INDEX IF NOT EXISTS idx_email_verification_user_id ON email_verification(user_id)',
        'CREATE INDEX IF NOT EXISTS idx_email_verification_token ON email_verification(token)',
        'CREATE INDEX IF NOT EXISTS idx_password_reset_user_id ON password_reset(user_id)',
        'CREATE INDEX IF NOT EXISTS idx_password_reset_token ON password_reset(token)',
      ];

      for (const index of indexes) {
        try {
          await this.database.query(index);
        } catch (e) {
          // Index may already exist, ignore error
        }
      }
      this.logger.log('Indexes created');

      // Seed default data
      await this.seedDefaultData();

      this.logger.log('Database initialization completed successfully');
    } catch (error) {
      this.logger.error('Failed to initialize database', error);
      throw error;
    }
  }

  private async seedDefaultData() {
    try {
      // Seed default admin user (password: admin123)
      // Using freshly generated bcrypt hash for "admin123"
      await this.database.query(`
        INSERT INTO users (id, email, password_hash, name, role) VALUES
          ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'admin@novastack.com', '$2a$12$xDLzazvYvivMzCRblAp3fOGKUfeSFcGe8LG4IaLva5NNaPkFgYkNO', 'Admin', 'admin')
        ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
      `);

      // Seed default test user (password: test123)
      await this.database.query(`
        INSERT INTO users (id, email, password_hash, name, role) VALUES
          ('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'test@novastack.com', '$2a$12$xDLzazvYvivMzCRblAp3fOGKUfeSFcGe8LG4IaLva5NNaPkFgYkNO', 'Test User', 'user')
        ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
      `);

      // Seed demo agents
      await this.database.query(`
        INSERT INTO agents (id, user_id, name, description, purpose, system_prompt, provider, model_id, config) VALUES
          ('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Customer Support Assistant', 'A helpful AI assistant for customer support', 'Customer Support', 'You are a helpful, friendly customer support assistant. Be polite, patient, and concise. Always try to understand the user''s issue and provide clear, actionable solutions.', 'openrouter', 'google/gemini-2.0-flash-001', '{"temperature": 0.7, "max_tokens": 1000}')
        ON CONFLICT DO NOTHING
      `);

      await this.database.query(`
        INSERT INTO agents (id, user_id, name, description, purpose, system_prompt, provider, model_id, config) VALUES
          ('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'General Chat Bot', 'A general purpose AI chatbot', 'General Chat', 'You are a friendly, helpful AI assistant. Engage in pleasant conversations and provide useful information on a wide range of topics.', 'openrouter', 'deepseek/deepseek-chat', '{"temperature": 0.8, "max_tokens": 1500}')
        ON CONFLICT DO NOTHING
      `);

      // Seed default channels
      await this.database.query(`
        INSERT INTO channels (id, name, type, config, enabled) VALUES
          (uuid_generate_v4(), 'Website Widget', 'website', '{"widgetId": "", "apiKey": ""}', true),
          (uuid_generate_v4(), 'Telegram Bot', 'telegram', '{"botToken": "", "chatId": ""}', false)
        ON CONFLICT DO NOTHING
      `);

      // Seed models
      const models = [
        { name: 'gpt-4o', provider: 'openai', metadata: '{"display_name": "GPT-4o", "context_window": 128000}' },
        { name: 'gpt-4o-mini', provider: 'openai', metadata: '{"display_name": "GPT-4o Mini", "context_window": 128000}' },
        { name: 'claude-3-5-sonnet-20241022', provider: 'anthropic', metadata: '{"display_name": "Claude 3.5 Sonnet", "context_window": 200000}' },
        { name: 'gemini-1.5-pro', provider: 'gemini', metadata: '{"display_name": "Gemini 1.5 Pro", "context_window": 2000000}' },
        { name: 'gemini-1.5-flash', provider: 'gemini', metadata: '{"display_name": "Gemini 1.5 Flash", "context_window": 1000000}' },
        { name: 'google/gemini-2.0-flash-001', provider: 'openrouter', metadata: '{"display_name": "Gemini 2.0 Flash (Free)", "context_window": 1000000, "is_free": true}' },
        { name: 'deepseek/deepseek-chat', provider: 'openrouter', metadata: '{"display_name": "DeepSeek Chat (Free)", "context_window": 64000, "is_free": true}' },
        { name: 'deepseek/deepseek-coder', provider: 'openrouter', metadata: '{"display_name": "DeepSeek Coder (Free)", "context_window": 64000, "is_free": true}' },
        { name: 'qwen/qwen-2.5-72b-instruct', provider: 'openrouter', metadata: '{"display_name": "Qwen 2.5 72B (Free)", "context_window": 32768, "is_free": true}' },
        { name: 'step-3.5-flash', provider: 'openrouter', metadata: '{"display_name": "StepFun: Step 3.5 Flash (Free)", "context_window": 1000000, "is_free": true}' },
        { name: 'nvidia/nemotron-3-1-super-4k', provider: 'openrouter', metadata: '{"display_name": "NVIDIA: Nemotron 3 Super (Free)", "context_window": 4000, "is_free": true}' },
        { name: 'arcee-ai/trinity-large', provider: 'openrouter', metadata: '{"display_name": "Arcee AI: Trinity Large Preview (Free)", "context_window": 64000, "is_free": true}' },
        { name: 'zhipu/glm-4.5-air', provider: 'openrouter', metadata: '{"display_name": "Z.ai: GLM 4.5 Air (Free)", "context_window": 32000, "is_free": true}' },
      ];

      for (const model of models) {
        await this.database.query(
          'INSERT INTO models (name, provider, metadata) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
          [model.name, model.provider, model.metadata]
        );
      }

      this.logger.log('Default data seeded successfully');
    } catch (error) {
      this.logger.warn('Failed to seed default data (may already exist)', error);
    }
  }

  private async seedDefaultPlans() {
    try {
      // Seed default plans
      const plans = [
        {
          name: 'Free',
          stripe_price_id: 'price_free',
          features: JSON.stringify(['Basic AI models', '3 Agents', '100 messages/month', 'Community support']),
          price: 0,
          currency: 'usd',
          interval: 'month',
          limits: JSON.stringify({ max_agents: 3, messages_per_month: 100, tokens_per_month: 10000 }),
        },
        {
          name: 'Starter',
          stripe_price_id: 'price_starter_monthly',
          features: JSON.stringify(['All AI models', '10 Agents', '5,000 messages/month', 'All channels', 'Email support']),
          price: 1999,
          currency: 'usd',
          interval: 'month',
          limits: JSON.stringify({ max_agents: 10, messages_per_month: 5000, tokens_per_month: 100000 }),
        },
        {
          name: 'Pro',
          stripe_price_id: 'price_pro_monthly',
          features: JSON.stringify(['All AI models', '50 Agents', '25,000 messages/month', 'Priority support', 'Custom branding']),
          price: 4999,
          currency: 'usd',
          interval: 'month',
          limits: JSON.stringify({ max_agents: 50, messages_per_month: 25000, tokens_per_month: 500000 }),
        },
        {
          name: 'Enterprise',
          stripe_price_id: 'price_enterprise_monthly',
          features: JSON.stringify(['Unlimited everything', '24/7 support', 'Custom integrations', 'SLA']),
          price: 14999,
          currency: 'usd',
          interval: 'month',
          limits: JSON.stringify({ max_agents: -1, messages_per_month: -1, tokens_per_month: -1 }),
        },
      ];

      for (const plan of plans) {
        await this.database.query(
          'INSERT INTO plans (name, stripe_price_id, features, price, currency, interval, limits, is_active) VALUES ($1, $2, $3, $4, $5, $6, $7, true) ON CONFLICT (stripe_price_id) DO NOTHING',
          [plan.name, plan.stripe_price_id, plan.features, plan.price, plan.currency, plan.interval, plan.limits]
        );
      }

      this.logger.log('Default plans seeded successfully');
    } catch (error) {
      this.logger.warn('Failed to seed default plans (may already exist)', error);
    }
  }
}
