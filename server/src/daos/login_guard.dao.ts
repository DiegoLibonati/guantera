import type { Queryable } from "@/types/db";

import Db from "@/configs/db.config";

interface LoginReservation {
  attempt: number;
  accountId: string | null;
  passwordHash: string | null;
  confirmed: boolean;
}

interface DeletionReservation {
  attempt: number;
  passwordHash: string | null;
}

interface ReservationRow {
  failed_count: number;
  id: string | null;
  password_hash: string | null;
  confirmed: boolean | null;
}

const RESERVE_ATTEMPT = `INSERT INTO login_guards AS g (email_key, failed_count, locked_until)
  VALUES ($1, 1, NULL)
  ON CONFLICT (email_key) DO UPDATE SET
    failed_count = CASE WHEN g.locked_until IS NOT NULL AND g.locked_until <= now() THEN 1 ELSE g.failed_count + 1 END,
    locked_until = CASE
      WHEN g.locked_until IS NOT NULL AND g.locked_until <= now() THEN NULL
      WHEN g.failed_count + 1 >= 5 THEN now() + interval '15 minutes'
      ELSE NULL END
  WHERE g.locked_until IS NULL OR g.locked_until <= now()
  RETURNING failed_count`;

const LoginGuardDAO = {
  reserveForLogin: async (
    emailKey: Buffer,
    email: string,
    executor: Queryable = Db
  ): Promise<LoginReservation | null> => {
    const result = await executor.query<ReservationRow>(
      `WITH g AS (${RESERVE_ATTEMPT})
      SELECT g.failed_count, a.id, a.password_hash, a.confirmed_at IS NOT NULL AS confirmed
      FROM g LEFT JOIN accounts a ON a.email = $2`,
      [emailKey, email]
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      attempt: row.failed_count,
      accountId: row.id,
      passwordHash: row.password_hash,
      confirmed: row.confirmed === true && row.id !== null,
    };
  },

  reserveForDeletion: async (
    emailKey: Buffer,
    accountId: string,
    executor: Queryable = Db
  ): Promise<DeletionReservation | null> => {
    const result = await executor.query<{ failed_count: number; password_hash: string | null }>(
      `WITH g AS (${RESERVE_ATTEMPT})
      SELECT g.failed_count, a.password_hash FROM g LEFT JOIN accounts a ON a.id = $2`,
      [emailKey, accountId]
    );
    const row = result.rows[0];
    if (!row) return null;
    return { attempt: row.failed_count, passwordHash: row.password_hash };
  },

  clear: async (emailKey: Buffer, executor: Queryable = Db): Promise<void> => {
    await executor.query("DELETE FROM login_guards WHERE email_key = $1", [emailKey]);
  },
};

export default LoginGuardDAO;
