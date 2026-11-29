import type { Queryable } from "@/types/db";

import Db from "@/configs/db.config";

interface TouchedSession {
  accountId: string;
  email: string;
}

interface OpenAfterLoginInput {
  emailKey: Buffer;
  sessionHash: Buffer;
  accountId: string;
  email: string;
  ip: string | null;
}

const SessionDAO = {
  touch: async (tokenHash: Buffer, executor: Queryable = Db): Promise<TouchedSession | null> => {
    const result = await executor.query<{ account_id: string; email: string }>(
      `WITH s AS (
        UPDATE sessions SET last_seen_at = now()
        WHERE token_hash = $1 AND last_seen_at > now() - interval '30 days'
        RETURNING account_id
      )
      SELECT s.account_id, a.email FROM s JOIN accounts a ON a.id = s.account_id`,
      [tokenHash]
    );
    const row = result.rows[0];
    return row ? { accountId: row.account_id, email: row.email } : null;
  },

  openAfterLogin: async (
    { emailKey, sessionHash, accountId, email, ip }: OpenAfterLoginInput,
    executor: Queryable = Db
  ): Promise<void> => {
    await executor.query(
      `WITH g AS (
        DELETE FROM login_guards WHERE email_key = $1
      ), s AS (
        INSERT INTO sessions (token_hash, account_id) VALUES ($2, $3)
      )
      INSERT INTO activity_log (event, email, ip) VALUES ('login_succeeded', $4, $5)`,
      [emailKey, sessionHash, accountId, email, ip]
    );
  },

  close: async (tokenHash: Buffer, executor: Queryable = Db): Promise<void> => {
    await executor.query("DELETE FROM sessions WHERE token_hash = $1", [tokenHash]);
  },
};

export default SessionDAO;
