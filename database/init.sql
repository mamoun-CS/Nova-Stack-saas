-- Nova Stack Database Initialization Script
-- pgAdmin4 Ready — Run this once to initialize the schema

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- USERS
-- =============================================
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
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- =============================================
-- SEED DATA: DEFAULT USERS
-- =============================================
-- Default admin user (password: admin123) - bcrypt hash for "admin123"
INSERT INTO users (id, email, password_hash, name, role) VALUES
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'admin@novastack.com', '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewY5GyYIFcmC3N9u', 'Admin', 'admin')
ON CONFLICT DO NOTHING;

-- Default test user (password: test123)
INSERT INTO users (id, email, password_hash, name, role) VALUES
    ('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'test@novastack.com', '$2a$12$KIXnP4T1z7z9Y1z9Y1z9Le5ZrG5Yz6TtxMQJqhN8/LewY5GyYIFcmC3N9u', 'Test User', 'user')
ON CONFLICT DO NOTHING;

-- =============================================
-- AGENTS
-- =============================================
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
);

CREATE INDEX IF NOT EXISTS idx_agents_user_id ON agents(user_id);

-- =============================================
-- SEED DATA: SAMPLE AGENTS
-- =============================================
-- Sample customer support agent for demo purposes
INSERT INTO agents (id, user_id, name, description, purpose, system_prompt, provider, model_id, config) VALUES
    ('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'Customer Support Assistant', 'A helpful AI assistant for customer support', 'Customer Support', 'You are a helpful, friendly customer support assistant. Be polite, patient, and concise. Always try to understand the user''s issue and provide clear, actionable solutions. If you don''t know something, admit it and offer to find out.', 'openrouter', 'google/gemini-2.0-flash-001', '{"temperature": 0.7, "max_tokens": 1000}')
ON CONFLICT DO NOTHING;

-- Sample general chat agent for demo purposes
INSERT INTO agents (id, user_id, name, description, purpose, system_prompt, provider, model_id, config) VALUES
    ('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'General Chat Bot', 'A general purpose AI chatbot', 'General Chat', 'You are a friendly, helpful AI assistant. Engage in pleasant conversations and provide useful information on a wide range of topics.', 'openrouter', 'deepseek/deepseek-chat', '{"temperature": 0.8, "max_tokens": 1500}')
ON CONFLICT DO NOTHING;

-- =============================================
-- MODELS (cached from providers)
-- =============================================
CREATE TABLE IF NOT EXISTS models (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(255) NOT NULL,
    provider    VARCHAR(100) NOT NULL,
    metadata    JSONB NOT NULL DEFAULT '{}',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(name, provider)
);

CREATE INDEX IF NOT EXISTS idx_models_provider ON models(provider);

-- =============================================
-- SEED DATA: DEFAULT AI MODELS
-- =============================================
-- OpenAI Models
INSERT INTO models (name, provider, metadata) VALUES
    ('gpt-4o', 'openai', '{"display_name": "GPT-4o", "context_window": 128000, "supports_json": true}'),
    ('gpt-4o-mini', 'openai', '{"display_name": "GPT-4o Mini", "context_window": 128000, "supports_json": true}'),
    ('gpt-4-turbo', 'openai', '{"display_name": "GPT-4 Turbo", "context_window": 128000, "supports_json": true}'),
    ('gpt-3.5-turbo', 'openai', '{"display_name": "GPT-3.5 Turbo", "context_window": 16385, "supports_json": true}')
ON CONFLICT DO NOTHING;

-- Anthropic Models
INSERT INTO models (name, provider, metadata) VALUES
    ('claude-3-5-sonnet-20241022', 'anthropic', '{"display_name": "Claude 3.5 Sonnet", "context_window": 200000, "supports_json": true}'),
    ('claude-3-opus-20240229', 'anthropic', '{"display_name": "Claude 3 Opus", "context_window": 200000, "supports_json": true}'),
    ('claude-3-haiku-20240307', 'anthropic', '{"display_name": "Claude 3 Haiku", "context_window": 200000, "supports_json": true}')
ON CONFLICT DO NOTHING;

-- Google Gemini Models
INSERT INTO models (name, provider, metadata) VALUES
    ('gemini-1.5-pro', 'gemini', '{"display_name": "Gemini 1.5 Pro", "context_window": 2000000, "supports_json": true}'),
    ('gemini-1.5-flash', 'gemini', '{"display_name": "Gemini 1.5 Flash", "context_window": 1000000, "supports_json": true}'),
    ('gemini-1.0-pro', 'gemini', '{"display_name": "Gemini 1.0 Pro", "context_window": 32768, "supports_json": true}')
ON CONFLICT DO NOTHING;

-- OpenRouter Models (aggregated models from multiple providers)
INSERT INTO models (name, provider, metadata) VALUES
    ('openai/gpt-4o', 'openrouter', '{"display_name": "GPT-4o (OpenRouter)", "context_window": 128000, "supports_json": true}'),
    ('anthropic/claude-3.5-sonnet', 'openrouter', '{"display_name": "Claude 3.5 Sonnet (OpenRouter)", "context_window": 200000, "supports_json": true}'),
    ('google/gemini-pro-1.5', 'openrouter', '{"display_name": "Gemini Pro 1.5 (OpenRouter)", "context_window": 2000000, "supports_json": true}'),
    ('meta-llama/llama-3.1-70b-instruct', 'openrouter', '{"display_name": "Llama 3.1 70B", "context_window": 128000, "supports_json": true}')
ON CONFLICT DO NOTHING;

-- =============================================
-- SEED DATA: FREE AI MODELS (OpenRouter)
-- =============================================
INSERT INTO models (name, provider, metadata) VALUES
    ('google/gemini-2.0-flash-001', 'openrouter', '{"display_name": "Gemini 2.0 Flash (Free)", "context_window": 1000000, "supports_json": true, "is_free": true}'),
    ('deepseek/deepseek-chat', 'openrouter', '{"display_name": "DeepSeek Chat (Free)", "context_window": 64000, "supports_json": true, "is_free": true}'),
    ('deepseek/deepseek-coder', 'openrouter', '{"display_name": "DeepSeek Coder (Free)", "context_window": 64000, "supports_json": true, "is_free": true}'),
    ('qwen/qwen-2.5-72b-instruct', 'openrouter', '{"display_name": "Qwen 2.5 72B (Free)", "context_window": 32768, "supports_json": true, "is_free": true}'),
    ('mistralai/mistral-7b-instruct', 'openrouter', '{"display_name": "Mistral 7B (Free)", "context_window": 32000, "supports_json": true, "is_free": true}'),
    ('meta-llama/llama-3.1-8b-instruct', 'openrouter', '{"display_name": "Llama 3.1 8B (Free)", "context_window": 128000, "supports_json": true, "is_free": true}'),
    ('step-3.5-flash', 'openrouter', '{"display_name": "StepFun: Step 3.5 Flash (Free)", "context_window": 1000000, "supports_json": true, "is_free": true}'),
    ('nvidia/nemotron-3-1-super-4k', 'openrouter', '{"display_name": "NVIDIA: Nemotron 3 Super (Free)", "context_window": 4000, "supports_json": true, "is_free": true}'),
    ('arcee-ai/trinity-large', 'openrouter', '{"display_name": "Arcee AI: Trinity Large Preview (Free)", "context_window": 64000, "supports_json": true, "is_free": true}'),
    ('zhipu/glm-4.5-air', 'openrouter', '{"display_name": "Z.ai: GLM 4.5 Air (Free)", "context_window": 32000, "supports_json": true, "is_free": true}')
ON CONFLICT DO NOTHING;

-- Custom Provider Models
INSERT INTO models (name, provider, metadata) VALUES
    ('custom', 'custom', '{"display_name": "Custom Model", "context_window": 0, "supports_json": false}')
ON CONFLICT DO NOTHING;

-- =============================================
-- CHANNELS
-- =============================================
CREATE TABLE IF NOT EXISTS channels (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name        VARCHAR(255) NOT NULL,
    type        VARCHAR(100) NOT NULL,
    config      JSONB NOT NULL DEFAULT '{}',
    enabled     BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Insert default channels
INSERT INTO channels (id, name, type, config, enabled) VALUES
    (uuid_generate_v4(), 'Website Widget', 'website', '{"widgetId": "", "apiKey": ""}', true),
    (uuid_generate_v4(), 'Telegram Bot', 'telegram', '{"botToken": "", "chatId": ""}', false),
    (uuid_generate_v4(), 'WhatsApp', 'whatsapp', '{"phoneNumber": "", "apiKey": ""}', false),
    (uuid_generate_v4(), 'Messenger', 'messenger', '{"pageId": "", "accessToken": ""}', false),
    (uuid_generate_v4(), 'Instagram', 'instagram', '{"username": "", "password": ""}', false),
    (uuid_generate_v4(), 'Twitter/X', 'twitter', '{"apiKey": "", "apiSecret": ""}', false),
    (uuid_generate_v4(), 'LinkedIn', 'linkedin', '{"clientId": "", "clientSecret": ""}', false),
    (uuid_generate_v4(), 'TikTok', 'tiktok', '{"apiKey": ""}', false),
    (uuid_generate_v4(), 'Snapchat', 'snapchat', '{"clientId": "", "clientSecret": ""}', false),
    (uuid_generate_v4(), 'YouTube', 'youtube', '{"apiKey": ""}', false),
    (uuid_generate_v4(), 'Threads', 'threads', '{"enabled": false}')
ON CONFLICT DO NOTHING;

-- =============================================
-- CONVERSATIONS
-- =============================================
CREATE TABLE IF NOT EXISTS conversations (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_id    UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    channel_id  UUID NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_agent_id ON conversations(agent_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);

-- =============================================
-- MESSAGES
-- =============================================
CREATE TABLE IF NOT EXISTS messages (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    agent_id        UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
    channel_id      UUID NOT NULL REFERENCES channels(id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    conversation_id UUID REFERENCES conversations(id) ON DELETE SET NULL,
    input_text      TEXT NOT NULL,
    output_text     TEXT NOT NULL,
    tokens_used     INTEGER,
    latency_ms      INTEGER,
    metadata        JSONB NOT NULL DEFAULT '{}',
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_agent_id ON messages(agent_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages(created_at DESC);

-- =============================================
-- Auto-update updated_at on agents
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_agents_updated_at
BEFORE UPDATE ON agents
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
