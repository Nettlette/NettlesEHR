-- Invitation-only user accounts, sessions, and two-factor authentication.

CREATE TABLE users (
  id                       bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username                 text NOT NULL CHECK (username ~ '^[A-Za-z0-9._-]{3,32}$'),
  email                    text NOT NULL CHECK (position('@' in email) > 1),
  password_hash            text NOT NULL,
  -- Set for invited users (temporary password) and after an admin reset.
  must_change_password     boolean NOT NULL DEFAULT true,
  temp_password_expires_at timestamptz,
  password_changed_at      timestamptz,
  -- TOTP secrets are AES-256-GCM encrypted with AUTH_ENCRYPTION_KEY.
  totp_secret              text,
  totp_pending_secret      text,
  totp_last_step           bigint,
  failed_login_count       integer NOT NULL DEFAULT 0,
  locked_until             timestamptz,
  disabled_at              timestamptz,
  created_at               timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_username_key ON users (lower(username));
CREATE UNIQUE INDEX users_email_key ON users (lower(email));

-- Only SHA-256 hashes of tokens are stored; the raw token lives on the device.
CREATE TABLE sessions (
  token_hash  bytea PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at  timestamptz NOT NULL DEFAULT now(),
  expires_at  timestamptz NOT NULL
);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);

-- Short-lived step between a correct password and a correct 2FA code.
CREATE TABLE mfa_challenges (
  token_hash  bytea PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  attempts    integer NOT NULL DEFAULT 0,
  expires_at  timestamptz NOT NULL
);

CREATE TABLE recovery_codes (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id     bigint NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  code_hash   bytea NOT NULL,
  used_at     timestamptz
);
CREATE INDEX recovery_codes_user_id_idx ON recovery_codes (user_id);
