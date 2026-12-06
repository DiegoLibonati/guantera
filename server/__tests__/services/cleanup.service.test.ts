import pg from "pg";

import CleanupService from "@/services/cleanup.service";

import { CLEANUP_LOCK_KEY } from "@/constants/vars.constant";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { seedAccount, seedEmailChange, seedSession } from "@tests/__mocks__/session.mock";

const emails = async (): Promise<string[]> => {
  const result = await runSql<{ email: string }>("SELECT email FROM accounts ORDER BY email");
  return result.rows.map((row) => row.email);
};

const counts = async (table: string): Promise<number> => {
  const result = await runSql<{ count: number }>(`SELECT count(*)::int AS count FROM ${table}`);
  return result.rows[0]!.count;
};

const key = (byte: number): Buffer => Buffer.alloc(32, byte);

const seedExpiredData = async (): Promise<void> => {
  await seedAccount({ email: "vieja@mail.com", confirmed: false });
  await seedAccount({ email: "nueva@mail.com", confirmed: false });
  await seedAccount({ email: "confirmada@mail.com" });
  await runSql(
    "UPDATE accounts SET created_at = now() - interval '7 days 1 minute' WHERE email IN ('vieja@mail.com', 'confirmada@mail.com')"
  );
  await runSql(
    "UPDATE accounts SET created_at = now() - interval '6 days' WHERE email = 'nueva@mail.com'"
  );
  const accountId = (
    await runSql<{ id: string }>("SELECT id FROM accounts WHERE email = 'confirmada@mail.com'")
  ).rows[0]!.id;
  await seedSession(accountId);
  await seedSession(accountId);
  await runSql(
    "UPDATE sessions SET last_seen_at = now() - interval '30 days 1 minute' WHERE token_hash = (SELECT token_hash FROM sessions LIMIT 1)"
  );
  await runSql(
    "UPDATE sessions SET last_seen_at = now() - interval '29 days' WHERE last_seen_at > now() - interval '1 day'"
  );
  await runSql(
    "INSERT INTO activity_log (event, at) VALUES ('error', now() - interval '29 days 23 hours 51 minutes'), ('error', now() - interval '29 days 23 hours')"
  );
  await runSql(
    "INSERT INTO login_guards (email_key, failed_count, locked_until) VALUES ($1, 5, now() - interval '1 minute'), ($2, 5, now() + interval '10 minutes'), ($3, 3, NULL)",
    [key(1), key(2), key(3)]
  );
  await runSql(
    "INSERT INTO email_sends (email_key, kind, sent_at) VALUES ($1, 'confirm', ARRAY[now() - interval '61 minutes']), ($2, 'reset', ARRAY[now() - interval '5 minutes'])",
    [key(4), key(5)]
  );
};

beforeEach(resetDatabase);

describe("CleanupService.run", () => {
  it("borra lo vencido en las cinco tablas con 2 sentencias", async () => {
    await seedExpiredData();
    const queries = countQueries();

    expect(await CleanupService.run()).toBe(true);

    expect(queries.count()).toBe(2);
    expect(await emails()).toEqual(["confirmada@mail.com", "nueva@mail.com"]);
    expect(await counts("sessions")).toBe(1);
    const log = await runSql<{ recent: boolean }>(
      "SELECT at > now() - interval '29 days 23 hours 30 minutes' AS recent FROM activity_log"
    );
    expect(log.rows).toEqual([{ recent: true }]);
    const guards = await runSql<{ email_key: Buffer }>(
      "SELECT email_key FROM login_guards ORDER BY email_key"
    );
    expect(guards.rows.map((row) => row.email_key[0])).toEqual([2, 3]);
    const sends = await runSql<{ email_key: Buffer }>("SELECT email_key FROM email_sends");
    expect(sends.rows.map((row) => row.email_key[0])).toEqual([5]);
  });

  it("borra los cambios de email vencidos y deja los que no vencieron, con 2 sentencias (R8)", async () => {
    const ana = await seedAccount({ email: "ana@mail.com" });
    const beto = await seedAccount({ email: "beto@mail.com" });
    await seedEmailChange(ana, "ana.perez@mail.com", "-1 minute");
    await seedEmailChange(beto, "beto.nuevo@mail.com", "1 minute");
    const queries = countQueries();

    expect(await CleanupService.run()).toBe(true);

    expect(queries.count()).toBe(2);
    const left = await runSql<{ email: string }>("SELECT email FROM email_changes");
    expect(left.rows).toEqual([{ email: "beto.nuevo@mail.com" }]);
  });

  it("devuelve false y no borra nada si otra conexión tiene el lock", async () => {
    await seedExpiredData();
    const other = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await other.connect();
    await other.query("SELECT pg_advisory_lock($1)", [CLEANUP_LOCK_KEY]);

    expect(await CleanupService.run()).toBe(false);

    await other.query("SELECT pg_advisory_unlock($1)", [CLEANUP_LOCK_KEY]);
    await other.end();
    expect(await counts("accounts")).toBe(3);
    expect(await counts("sessions")).toBe(2);
  });
});
