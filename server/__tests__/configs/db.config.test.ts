import pg from "pg";

import Db, { DbUnavailableError } from "@/configs/db.config";

import { resetDatabase, runSql } from "@tests/__mocks__/db.mock";

const countErrors = async (): Promise<number> => {
  const result = await runSql<{ count: number }>(
    "SELECT count(*)::int AS count FROM activity_log WHERE event = 'error'"
  );
  return result.rows[0]!.count;
};

const insertError = "INSERT INTO activity_log (event) VALUES ('error')";

beforeEach(resetDatabase);

describe("Db.query", () => {
  it("devuelve bigint como number y date como texto AAAA-MM-DD", async () => {
    const result = await Db.query<{ n: number; d: string }>(
      "SELECT 9007199254740991::bigint AS n, DATE '2026-03-15' AS d"
    );

    expect(result.rows[0]).toEqual({ n: 9007199254740991, d: "2026-03-15" });
  });

  it("relanza el error original si la sentencia tiene un error de sintaxis", async () => {
    const outcome = Db.query("SELEC 1");

    await expect(outcome).rejects.toThrow("syntax error");
    await expect(outcome).rejects.not.toBeInstanceOf(DbUnavailableError);
  });

  it("lanza DbUnavailableError si no se puede conectar", async () => {
    const closedPool = new pg.Pool({
      connectionString: "postgres://guantera@127.0.0.1:1/guantera_test",
      connectionTimeoutMillis: 2000,
    });

    await expect(Db.query("SELECT 1", undefined, closedPool)).rejects.toBeInstanceOf(
      DbUnavailableError
    );
    await closedPool.end();
  });
});

describe("Db.transaction", () => {
  it("con commit false no deja la fila", async () => {
    const value = await Db.transaction(async (tx) => {
      await tx.query(insertError);
      return { commit: false, value: "listo" };
    });

    expect(value).toBe("listo");
    expect(await countErrors()).toBe(0);
  });

  it("con commit true deja la fila", async () => {
    await Db.transaction(async (tx) => {
      await tx.query(insertError);
      return { commit: true, value: null };
    });

    expect(await countErrors()).toBe(1);
  });

  it("si fn lanza, no deja la fila y relanza el mismo error", async () => {
    const failure = new Error("falló");

    await expect(
      Db.transaction(async (tx) => {
        await tx.query(insertError);
        throw failure;
      })
    ).rejects.toBe(failure);
    expect(await countErrors()).toBe(0);
  });
});
