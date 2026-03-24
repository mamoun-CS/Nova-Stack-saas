-- =============================================
-- BILLING & SUBSCRIPTION TABLES
-- =============================================
-- STEP 1: Billing & Subscription System with Stripe

-- PLANS: Subscription plans with Stripe price IDs
CREATE TABLE IF NOT EXISTS plans (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            VARCHAR(100) NOT NULL,
    stripe_price_id VARCHAR(255) UNIQUE NOT NULL,
    stripe_product_id VARCHAR(255),
    features        JSONB NOT NULL DEFAULT '[]',
    price           INTEGER NOT NULL, -- in cents
    currency        VARCHAR(10) NOT NULL DEFAULT 'usd',
    interval        VARCHAR(20) NOT NULL DEFAULT 'month', -- month, year
    limits          JSONB NOT NULL DEFAULT '{}',
    is_active       BOOLEAN NOT NULL DEFAULT true,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_plans_stripe_price_id ON plans(stripe_price_id);
CREATE INDEX IF NOT EXISTS idx_plans_is_active ON plans(is_active);

-- SUBSCRIPTIONS: User subscriptions
CREATE TABLE IF NOT EXISTS subscriptions (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id                 UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan_id                 UUID NOT NULL REFERENCES plans(id),
    stripe_subscription_id  VARCHAR(255) UNIQUE NOT NULL,
    stripe_customer_id      VARCHAR(255),
    status                  VARCHAR(50) NOT NULL DEFAULT 'inactive', -- active, inactive, canceled, past_due, trialing
    current_period_start    TIMESTAMPTZ,
    current_period_end      TIMESTAMPTZ,
    cancel_at_period_end    BOOLEAN NOT NULL DEFAULT false,
    canceled_at             TIMESTAMPTZ,
    trial_start             TIMESTAMPTZ,
    trial_end               TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_stripe_id ON subscriptions(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status);

-- INVOICES: Billing invoices from Stripe
CREATE TABLE IF NOT EXISTS invoices (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subscription_id     UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
    stripe_invoice_id   VARCHAR(255) UNIQUE NOT NULL,
    stripe_invoice_url  VARCHAR(500),
    amount              INTEGER NOT NULL, -- in cents
    currency            VARCHAR(10) NOT NULL DEFAULT 'usd',
    status              VARCHAR(50) NOT NULL DEFAULT 'draft', -- draft, open, paid, void, uncollectible
    paid_at             TIMESTAMPTZ,
    due_date            TIMESTAMPTZ,
    period_start       TIMESTAMPTZ,
    period_end         TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoices_user_id ON invoices(user_id);
CREATE INDEX IF NOT EXISTS idx_invoices_stripe_id ON invoices(stripe_invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);

-- USAGE: Track API usage per user/agent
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
);

CREATE INDEX IF NOT EXISTS idx_usage_user_id ON usage(user_id);
CREATE INDEX IF NOT EXISTS idx_usage_agent_id ON usage(agent_id);
CREATE INDEX IF NOT EXISTS idx_usage_date ON usage(date);

-- =============================================
-- SEED DATA: DEFAULT PLANS
-- =============================================

-- Free Plan
INSERT INTO plans (id, name, stripe_price_id, stripe_product_id, features, price, currency, interval, limits, is_active) VALUES
    (uuid_generate_v4(), 'Free', 'price_free', NULL, 
     '["Basic AI models", "3 Agents", "100 messages/month", "Community support"]',
     0, 'usd', 'month',
     '{"max_agents": 3, "messages_per_month": 100, "tokens_per_month": 10000, "channels": ["website"], "support": "community"}',
     true)
ON CONFLICT DO NOTHING;

-- Starter Plan
INSERT INTO plans (id, name, stripe_price_id, stripe_product_id, features, price, currency, interval, limits, is_active) VALUES
    (uuid_generate_v4(), 'Starter', 'price_starter_monthly', NULL,
     '["All AI models", "10 Agents", "5,000 messages/month", "100,000 tokens/month", "All channels", "Email support"]',
     1999, 'usd', 'month',
     '{"max_agents": 10, "messages_per_month": 5000, "tokens_per_month": 100000, "channels": ["website", "telegram", "whatsapp"], "support": "email"}',
     true)
ON CONFLICT DO NOTHING;

-- Pro Plan
INSERT INTO plans (id, name, stripe_price_id, stripe_product_id, features, price, currency, interval, limits, is_active) VALUES
    (uuid_generate_v4(), 'Pro', 'price_pro_monthly', NULL,
     '["All AI models", "50 Agents", "25,000 messages/month", "500,000 tokens/month", "All channels", "Priority support", "Custom branding"]',
     4999, 'usd', 'month',
     '{"max_agents": 50, "messages_per_month": 25000, "tokens_per_month": 500000, "channels": ["website", "telegram", "whatsapp", "messenger", "instagram"], "support": "priority", "custom_branding": true}',
     true)
ON CONFLICT DO NOTHING;

-- Enterprise Plan
INSERT INTO plans (id, name, stripe_price_id, stripe_product_id, features, price, currency, interval, limits, is_active) VALUES
    (uuid_generate_v4(), 'Enterprise', 'price_enterprise_monthly', NULL,
     '["All AI models", "Unlimited Agents", "Unlimited messages", "Unlimited tokens", "All channels", "24/7 support", "Custom integrations", "SLA"]',
     14999, 'usd', 'month',
     '{"max_agents": -1, "messages_per_month": -1, "tokens_per_month": -1, "channels": ["website", "telegram", "whatsapp", "messenger", "instagram", "twitter", "linkedin", "tiktok"], "support": "24_7", "custom_branding": true, "custom_integrations": true, "sla": true}',
     true)
ON CONFLICT DO NOTHING;

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION update_billing_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_plans_updated_at
BEFORE UPDATE ON plans
FOR EACH ROW EXECUTE FUNCTION update_billing_updated_at_column();

CREATE TRIGGER trg_subscriptions_updated_at
BEFORE UPDATE ON subscriptions
FOR EACH ROW EXECUTE FUNCTION update_billing_updated_at_column();

CREATE TRIGGER trg_invoices_updated_at
BEFORE UPDATE ON invoices
FOR EACH ROW EXECUTE FUNCTION update_billing_updated_at_column();

CREATE TRIGGER trg_usage_updated_at
BEFORE UPDATE ON usage
FOR EACH ROW EXECUTE FUNCTION update_billing_updated_at_column();