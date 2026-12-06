import type { Queryable } from "@/types/db";

import Db from "@/configs/db.config";

interface NewUnconfirmedAccount {
  email: string;
  passwordHash: string;
  linkHash: Buffer;
}

interface PasswordResetInput {
  linkHash: Buffer;
  passwordHash: string;
  emailKey: Buffer;
  ip: string | null;
}

interface DeletionInput {
  accountId: string;
  emailKey: Buffer;
  ip: string | null;
}

interface PasswordChangeInput {
  accountId: string;
  passwordHash: string;
  verifiedHash: string;
  sessionHash: Buffer;
  emailKey: Buffer;
  ip: string | null;
}

interface ConfirmInput {
  linkHash: Buffer;
  sessionHash: Buffer;
  ip: string | null;
}

const AccountDAO = {
  createOrReplaceUnconfirmed: async (
    { email, passwordHash, linkHash }: NewUnconfirmedAccount,
    executor: Queryable = Db
  ): Promise<string | null> => {
    const result = await executor.query<{ id: string }>(
      `INSERT INTO accounts (email, password_hash, link_purpose, link_token_hash, link_expires_at)
      VALUES ($1, $2, 'confirm', $3, now() + interval '24 hours')
      ON CONFLICT (email) DO UPDATE SET
        password_hash = EXCLUDED.password_hash,
        created_at = now(),
        link_purpose = 'confirm',
        link_token_hash = EXCLUDED.link_token_hash,
        link_expires_at = EXCLUDED.link_expires_at
      WHERE accounts.confirmed_at IS NULL
      RETURNING id`,
      [email, passwordHash, linkHash]
    );
    return result.rows[0]?.id ?? null;
  },

  renewConfirmLink: async (
    email: string,
    linkHash: Buffer,
    executor: Queryable = Db
  ): Promise<string | null> => {
    const result = await executor.query<{ id: string }>(
      `UPDATE accounts SET link_purpose = 'confirm', link_token_hash = $2, link_expires_at = now() + interval '24 hours'
      WHERE email = $1 AND confirmed_at IS NULL
      RETURNING id`,
      [email, linkHash]
    );
    return result.rows[0]?.id ?? null;
  },

  confirm: async (
    { linkHash, sessionHash, ip }: ConfirmInput,
    executor: Queryable = Db
  ): Promise<string | null> => {
    const result = await executor.query<{ email: string }>(
      `WITH a AS (
        UPDATE accounts SET confirmed_at = now(), link_purpose = NULL, link_token_hash = NULL, link_expires_at = NULL
        WHERE link_token_hash = $1 AND link_purpose = 'confirm' AND link_expires_at >= now()
        RETURNING id, email
      ), s AS (
        INSERT INTO sessions (token_hash, account_id) SELECT $2::bytea, id FROM a
      ), l AS (
        INSERT INTO activity_log (event, email, ip) SELECT 'account_confirmed', email, $3::inet FROM a
      )
      SELECT email FROM a`,
      [linkHash, sessionHash, ip]
    );
    return result.rows[0]?.email ?? null;
  },

  setResetLink: async (
    email: string,
    linkHash: Buffer,
    executor: Queryable = Db
  ): Promise<string | null> => {
    const result = await executor.query<{ id: string }>(
      `UPDATE accounts SET link_purpose = 'reset', link_token_hash = $2, link_expires_at = now() + interval '1 hour'
      WHERE email = $1 AND confirmed_at IS NOT NULL
      RETURNING id`,
      [email, linkHash]
    );
    return result.rows[0]?.id ?? null;
  },

  isResetLinkValid: async (linkHash: Buffer, executor: Queryable = Db): Promise<boolean> => {
    const result = await executor.query(
      "SELECT 1 FROM accounts WHERE link_token_hash = $1 AND link_purpose = 'reset' AND link_expires_at >= now()",
      [linkHash]
    );
    return result.rows.length > 0;
  },

  findEmailByResetLink: async (
    linkHash: Buffer,
    executor: Queryable = Db
  ): Promise<string | null> => {
    const result = await executor.query<{ email: string }>(
      "SELECT email FROM accounts WHERE link_token_hash = $1 AND link_purpose = 'reset' AND link_expires_at >= now()",
      [linkHash]
    );
    return result.rows[0]?.email ?? null;
  },

  applyPasswordReset: async (
    { linkHash, passwordHash, emailKey, ip }: PasswordResetInput,
    executor: Queryable = Db
  ): Promise<boolean> => {
    const result = await executor.query<{ changed: number }>(
      `WITH a AS (
        UPDATE accounts SET password_hash = $2, link_purpose = NULL, link_token_hash = NULL, link_expires_at = NULL
        WHERE link_token_hash = $1 AND link_purpose = 'reset' AND link_expires_at >= now()
        RETURNING id, email
      ), s AS (
        DELETE FROM sessions WHERE account_id IN (SELECT id FROM a)
      ), c AS (
        DELETE FROM email_changes WHERE account_id IN (SELECT id FROM a)
      ), g AS (
        DELETE FROM login_guards WHERE email_key = $3 AND EXISTS (SELECT 1 FROM a)
      ), l AS (
        INSERT INTO activity_log (event, email, ip) SELECT 'password_reset', email, $4::inet FROM a
      )
      SELECT count(*)::int AS changed FROM a`,
      [linkHash, passwordHash, emailKey, ip]
    );
    return (result.rows[0]?.changed ?? 0) > 0;
  },

  changePassword: async (
    { accountId, passwordHash, verifiedHash, sessionHash, emailKey, ip }: PasswordChangeInput,
    executor: Queryable = Db
  ): Promise<boolean> => {
    const result = await executor.query<{ changed: number }>(
      `WITH a AS (
        UPDATE accounts SET password_hash = $2, link_purpose = NULL, link_token_hash = NULL, link_expires_at = NULL
        WHERE id = $1 AND password_hash = $3
        RETURNING id, email
      ), s AS (
        DELETE FROM sessions WHERE account_id IN (SELECT id FROM a) AND token_hash <> $4
      ), c AS (
        DELETE FROM email_changes WHERE account_id IN (SELECT id FROM a)
      ), g AS (
        DELETE FROM login_guards WHERE email_key = $5
      ), l AS (
        INSERT INTO activity_log (event, email, ip) SELECT 'password_changed', email, $6::inet FROM a
      )
      SELECT count(*)::int AS changed FROM a`,
      [accountId, passwordHash, verifiedHash, sessionHash, emailKey, ip]
    );
    return (result.rows[0]?.changed ?? 0) > 0;
  },

  deleteWithLog: async (
    { accountId, emailKey, ip }: DeletionInput,
    executor: Queryable = Db
  ): Promise<void> => {
    await executor.query(
      `WITH a AS (
        DELETE FROM accounts WHERE id = $1 RETURNING email
      ), g AS (
        DELETE FROM login_guards WHERE email_key = $2
      )
      INSERT INTO activity_log (event, email, ip) SELECT 'account_deleted', email, $3::inet FROM a`,
      [accountId, emailKey, ip]
    );
  },
};

export default AccountDAO;
