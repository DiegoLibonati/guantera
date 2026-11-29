import type { EmailKind } from "@/types/app";
import type { Queryable } from "@/types/db";

import Db from "@/configs/db.config";

const EmailSendDAO = {
  reserve: async (
    emailKey: Buffer,
    kind: EmailKind,
    executor: Queryable = Db
  ): Promise<string | null> => {
    const result = await executor.query<{ reserved_at: string }>(
      `INSERT INTO email_sends AS e (email_key, kind, sent_at) VALUES ($1, $2, ARRAY[now()])
      ON CONFLICT (email_key, kind) DO UPDATE SET
        sent_at = array_append(ARRAY(SELECT t FROM unnest(e.sent_at) t WHERE t > now() - interval '60 minutes'), now())
      WHERE NOT EXISTS (SELECT 1 FROM unnest(e.sent_at) t WHERE t > now() - interval '1 minute')
        AND (SELECT count(*) FROM unnest(e.sent_at) t WHERE t > now() - interval '60 minutes') < 5
      RETURNING now()::text AS reserved_at`,
      [emailKey, kind]
    );
    return result.rows[0]?.reserved_at ?? null;
  },

  releaseAfterFailure: async (
    emailKey: Buffer,
    kind: EmailKind,
    reservedAt: string,
    email: string,
    ip: string | null,
    executor: Queryable = Db
  ): Promise<void> => {
    await executor.query(
      `WITH u AS (
        UPDATE email_sends SET sent_at = array_remove(sent_at, $3::timestamptz)
        WHERE email_key = $1 AND kind = $2 AND cardinality(sent_at) > 1
      ), d AS (
        DELETE FROM email_sends
        WHERE email_key = $1 AND kind = $2 AND cardinality(sent_at) = 1 AND sent_at[1] = $3::timestamptz
      )
      INSERT INTO activity_log (event, email, ip) VALUES ('email_failed', $4, $5)`,
      [emailKey, kind, reservedAt, email, ip]
    );
  },
};

export default EmailSendDAO;
