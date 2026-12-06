CREATE TABLE email_changes (
  account_id uuid PRIMARY KEY REFERENCES accounts (id) ON DELETE CASCADE,
  email text NOT NULL CHECK (char_length(email) <= 254),
  token_hash bytea NOT NULL UNIQUE CHECK (octet_length(token_hash) = 32),
  expires_at timestamptz NOT NULL
);

CREATE INDEX email_changes_expires_at_idx ON email_changes (expires_at);

ALTER TABLE email_sends DROP CONSTRAINT email_sends_kind_check;
ALTER TABLE email_sends ADD CONSTRAINT email_sends_kind_check CHECK (kind IN ('confirm', 'reset', 'email_change'));

ALTER TABLE activity_log ADD COLUMN new_email text;
ALTER TABLE activity_log DROP CONSTRAINT activity_log_event_check;
ALTER TABLE activity_log ADD CONSTRAINT activity_log_event_check CHECK (event IN ('login_succeeded', 'login_failed', 'login_locked', 'confirmation_link_requested', 'reset_link_requested', 'account_created', 'account_confirmed', 'account_deleted', 'password_reset', 'email_failed', 'error', 'email_change_requested', 'email_changed', 'password_changed'));
ALTER TABLE activity_log ADD CONSTRAINT activity_log_new_email_check CHECK ((new_email IS NOT NULL) = (event IN ('email_change_requested', 'email_changed')));
