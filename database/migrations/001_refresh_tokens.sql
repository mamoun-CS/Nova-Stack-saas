-- =============================================
-- REFRESH TOKENS TABLE
-- =============================================
-- This table stores refresh tokens for the token rotation system
-- Each refresh token is associated with a user and has an expiration time

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token       VARCHAR(255) UNIQUE NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for efficient lookups
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token);
CREATE INDEX IF NOT EXISTS idx_refresh_tokens_revoked ON refresh_tokens(revoked);

-- Comment for documentation
COMMENT ON TABLE refresh_tokens IS 'Stores refresh tokens for token rotation. Each token has an expiration and can be revoked.';
COMMENT ON COLUMN refresh_tokens.user_id IS 'The user who owns this refresh token';
COMMENT ON COLUMN refresh_tokens.token IS 'The actual refresh token value (hashed in production)';
COMMENT ON COLUMN refresh_tokens.expires_at IS 'When this refresh token expires';
COMMENT ON COLUMN refresh_tokens.revoked IS 'Whether this token has been revoked (for logout or rotation)';