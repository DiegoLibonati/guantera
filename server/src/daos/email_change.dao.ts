import type { Queryable } from "@/types/db";

import Db from "@/configs/db.config";

import { EMAIL_CHANGE_KIND, EMAIL_SEND_LIMIT_SQL } from "@/constants/vars.constant";

interface RequestInput {
  accountEmailKey: Buffer;
  newEmailKey: Buffer;
  accountId: string;
  newEmail: string;
  tokenHash: Buffer;
  accountEmail: string;
  ip: string | null;
}

interface RequestOutcome {
  taken: boolean;
  reservedAt: string | null;
}

interface CancelInput {
  accountId: string;
  tokenHash: Buffer;
  newEmailKey: Buffer;
  reservedAt: string;
  newEmail: string;
  ip: string | null;
}

interface ConfirmOutcome {
  email: string;
  taken: boolean;
}

const EmailChangeDAO = {
  findPending: async (accountId: string, executor: Queryable = Db): Promise<string | null> => {
    const result = await executor.query<{ email: string }>(
      "SELECT email FROM email_changes WHERE account_id = $1 AND expires_at >= now()",
      [accountId]
    );
    return result.rows[0]?.email ?? null;
  },

  request: async (
    {
      accountEmailKey,
      newEmailKey,
      accountId,
      newEmail,
      tokenHash,
      accountEmail,
      ip,
    }: RequestInput,
    executor: Queryable = Db
  ): Promise<RequestOutcome> => {
    const result = await executor.query<{ taken: boolean; reserved_at: string | null }>(
      `WITH g AS (
        DELETE FROM login_guards WHERE email_key = $1
      ), t AS (
        SELECT EXISTS (SELECT 1 FROM accounts WHERE email = $4 AND confirmed_at IS NOT NULL) AS taken
      ), r AS (
        INSERT INTO email_sends AS e (email_key, kind, sent_at)
        SELECT $2::bytea, $8::text, ARRAY[now()] FROM t WHERE NOT t.taken
        ${EMAIL_SEND_LIMIT_SQL}
        RETURNING now()::text AS reserved_at
      ), c AS (
        INSERT INTO email_changes (account_id, email, token_hash, expires_at)
        SELECT $3::uuid, $4::text, $5::bytea, now() + interval '24 hours' FROM r
        ON CONFLICT (account_id) DO UPDATE SET
          email = EXCLUDED.email, token_hash = EXCLUDED.token_hash, expires_at = EXCLUDED.expires_at
      ), l AS (
        INSERT INTO activity_log (event, email, new_email, ip)
        SELECT 'email_change_requested', $6::text, $4::text, $7::inet FROM r
      )
      SELECT t.taken, (SELECT reserved_at FROM r) AS reserved_at FROM t`,
      [
        accountEmailKey,
        newEmailKey,
        accountId,
        newEmail,
        tokenHash,
        accountEmail,
        ip,
        EMAIL_CHANGE_KIND,
      ]
    );
    const row = result.rows[0];
    return { taken: row?.taken === true, reservedAt: row?.reserved_at ?? null };
  },

  cancelAfterFailure: async (
    { accountId, tokenHash, newEmailKey, reservedAt, newEmail, ip }: CancelInput,
    executor: Queryable = Db
  ): Promise<void> => {
    await executor.query(
      `WITH c AS (
        DELETE FROM email_changes WHERE account_id = $1 AND token_hash = $2
      ), u AS (
        UPDATE email_sends SET sent_at = array_remove(sent_at, $4::timestamptz)
        WHERE email_key = $3 AND kind = $7 AND cardinality(sent_at) > 1
      ), d AS (
        DELETE FROM email_sends
        WHERE email_key = $3 AND kind = $7 AND cardinality(sent_at) = 1 AND sent_at[1] = $4::timestamptz
      )
      INSERT INTO activity_log (event, email, ip) VALUES ('email_failed', $5, $6)`,
      [accountId, tokenHash, newEmailKey, reservedAt, newEmail, ip, EMAIL_CHANGE_KIND]
    );
  },

  confirm: async (
    tokenHash: Buffer,
    ip: string | null,
    executor: Queryable = Db
  ): Promise<ConfirmOutcome | null> => {
    const result = await executor.query<{ email: string; taken: boolean }>(
      `WITH c AS (
        DELETE FROM email_changes WHERE token_hash = $1 AND expires_at >= now()
        RETURNING account_id, email
      ), o AS (
        SELECT a.id, a.email FROM accounts a JOIN c ON a.id = c.account_id
      ), t AS (
        SELECT EXISTS (
          SELECT 1 FROM accounts a JOIN c ON a.email = c.email WHERE a.confirmed_at IS NOT NULL
        ) AS taken
      ), d AS (
        DELETE FROM accounts a USING c WHERE a.email = c.email AND a.confirmed_at IS NULL
        RETURNING a.id
      ), a AS (
        UPDATE accounts SET email = c.email, link_purpose = NULL, link_token_hash = NULL, link_expires_at = NULL
        FROM c, t
        WHERE accounts.id = c.account_id AND NOT t.taken AND (SELECT count(*) FROM d) >= 0
        RETURNING accounts.id
      ), l AS (
        INSERT INTO activity_log (event, email, new_email, ip)
        SELECT 'email_changed', o.email, c.email, $2::inet FROM a JOIN o ON o.id = a.id JOIN c ON c.account_id = a.id
      )
      SELECT c.email, t.taken FROM c, t`,
      [tokenHash, ip]
    );
    const row = result.rows[0];
    return row ? { email: row.email, taken: row.taken } : null;
  },

  cancelByToken: async (tokenHash: Buffer, executor: Queryable = Db): Promise<void> => {
    await executor.query("DELETE FROM email_changes WHERE token_hash = $1", [tokenHash]);
  },
};

export default EmailChangeDAO;
