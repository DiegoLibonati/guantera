import type { Queryable } from "@/types/db";

import { CLEANUP_LOCK_KEY } from "@/constants/vars.constant";

const CleanupDAO = {
  tryLock: async (tx: Queryable): Promise<boolean> => {
    const result = await tx.query<{ locked: boolean }>(
      "SELECT pg_try_advisory_xact_lock($1) AS locked",
      [CLEANUP_LOCK_KEY]
    );
    return result.rows[0]?.locked === true;
  },

  deleteExpired: async (tx: Queryable): Promise<void> => {
    await tx.query(
      `WITH a AS (
        DELETE FROM accounts WHERE confirmed_at IS NULL AND created_at < now() - interval '7 days'
      ), s AS (
        DELETE FROM sessions WHERE last_seen_at <= now() - interval '30 days'
      ), l AS (
        DELETE FROM activity_log WHERE at < now() - interval '30 days' + interval '10 minutes'
      ), g AS (
        DELETE FROM login_guards WHERE locked_until IS NOT NULL AND locked_until < now()
      ), e AS (
        DELETE FROM email_sends
        WHERE NOT EXISTS (SELECT 1 FROM unnest(sent_at) t WHERE t > now() - interval '60 minutes')
      ), c AS (
        DELETE FROM email_changes WHERE expires_at < now()
      )
      SELECT 1`
    );
  },
};

export default CleanupDAO;
