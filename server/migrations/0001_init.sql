CREATE TABLE accounts (
  id uuid PRIMARY KEY DEFAULT uuidv7(),
  email text NOT NULL UNIQUE CHECK (char_length(email) <= 254),
  password_hash text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  confirmed_at timestamptz,
  link_purpose text CHECK (link_purpose IN ('confirm', 'reset')),
  link_token_hash bytea UNIQUE CHECK (octet_length(link_token_hash) = 32),
  link_expires_at timestamptz,
  CHECK ((link_purpose IS NULL) = (link_token_hash IS NULL) AND (link_token_hash IS NULL) = (link_expires_at IS NULL)),
  CHECK (link_purpose IS DISTINCT FROM 'confirm' OR confirmed_at IS NULL),
  CHECK (link_purpose IS DISTINCT FROM 'reset' OR confirmed_at IS NOT NULL)
);

CREATE INDEX accounts_unconfirmed_created_at_idx ON accounts (created_at) WHERE confirmed_at IS NULL;

CREATE TABLE sessions (
  token_hash bytea PRIMARY KEY CHECK (octet_length(token_hash) = 32),
  account_id uuid NOT NULL REFERENCES accounts (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_seen_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX sessions_account_id_idx ON sessions (account_id);

CREATE INDEX sessions_last_seen_at_idx ON sessions (last_seen_at);

CREATE TABLE vehicles (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  account_id uuid NOT NULL UNIQUE REFERENCES accounts (id) ON DELETE CASCADE,
  plate text NOT NULL CHECK (char_length(plate) <= 9)
);

CREATE TABLE services (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  vehicle_id bigint NOT NULL REFERENCES vehicles (id) ON DELETE CASCADE,
  request_id uuid NOT NULL,
  date date NOT NULL CHECK (date >= DATE '1900-01-01'),
  km integer NOT NULL CHECK (km BETWEEN 0 AND 2000000),
  work_done text NOT NULL CHECK (char_length(work_done) BETWEEN 1 AND 500),
  cost_cents bigint CHECK (cost_cents BETWEEN 0 AND 99999999999),
  UNIQUE (vehicle_id, request_id)
);

CREATE TABLE login_guards (
  email_key bytea PRIMARY KEY CHECK (octet_length(email_key) = 32),
  failed_count smallint NOT NULL CHECK (failed_count BETWEEN 1 AND 5),
  locked_until timestamptz
);

CREATE INDEX login_guards_locked_until_idx ON login_guards (locked_until) WHERE locked_until IS NOT NULL;

CREATE TABLE email_sends (
  email_key bytea PRIMARY KEY CHECK (octet_length(email_key) = 32),
  sent_at timestamptz[] NOT NULL CHECK (cardinality(sent_at) BETWEEN 1 AND 5)
);

CREATE TABLE activity_log (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  at timestamptz NOT NULL DEFAULT now(),
  event text NOT NULL CHECK (event IN ('login_succeeded', 'login_failed', 'login_locked', 'confirmation_link_requested', 'reset_link_requested', 'account_created', 'account_confirmed', 'account_deleted', 'password_reset', 'email_failed', 'error')),
  email text,
  ip inet
);

CREATE INDEX activity_log_at_idx ON activity_log USING brin (at);
