import type { EmailKind } from "@/types/app";
import type { Queryable } from "@/types/db";

import Db from "@/configs/db.config";

import { EMAIL_SEND_LIMIT_SQL } from "@/constants/vars.constant";

const EmailSendDAO = {
  reserve: async (
    emailKey: Buffer,
    kind: EmailKind,
    executor: Queryable = Db
  ): Promise<string | null> => {
    const result = await executor.query<{ reserved_at: string }>(
      `INSERT INTO email_sends AS e (email_key, kind, sent_at) VALUES ($1, $2, ARRAY[now()])
      ${EMAIL_SEND_LIMIT_SQL}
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
