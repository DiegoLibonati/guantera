ALTER TABLE email_sends ADD COLUMN kind text NOT NULL DEFAULT 'confirm' CHECK (kind IN ('confirm', 'reset'));
ALTER TABLE email_sends ALTER COLUMN kind DROP DEFAULT;
ALTER TABLE email_sends DROP CONSTRAINT email_sends_pkey;
ALTER TABLE email_sends ADD PRIMARY KEY (email_key, kind);
