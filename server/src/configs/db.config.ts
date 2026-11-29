import pg from "pg";

import type { QueryResult, QueryResultRow } from "pg";
import type { Queryable, TxOutcome } from "@/types/db";

import { env } from "@/configs/env.config";

import {
  IDLE_IN_TRANSACTION_TIMEOUT_MS,
  POOL_CONNECTION_TIMEOUT_MS,
  STATEMENT_TIMEOUT_MS,
} from "@/constants/vars.constant";

pg.types.setTypeParser(pg.types.builtins.INT8, (value: string) => Number(value));
pg.types.setTypeParser(pg.types.builtins.DATE, (value: string) => value);

export class DbUnavailableError extends Error {
  override name = "DbUnavailableError";
}

const UNAVAILABLE_CODES = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "57P01",
  "57P03",
  "57014",
  "53300",
]);

const isUnavailable = (error: unknown): boolean => {
  if (typeof error !== "object" || error === null) return false;
  const { message, code } = error as { message?: unknown; code?: unknown };
  if (typeof message === "string" && message.includes("timeout exceeded when trying to connect")) {
    return true;
  }
  return typeof code === "string" && (UNAVAILABLE_CODES.has(code) || code.startsWith("08"));
};

const toDbError = (error: unknown): unknown =>
  isUnavailable(error)
    ? new DbUnavailableError("La base de datos no responde.", { cause: error })
    : error;

const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  max: env.DB_POOL_MAX,
  connectionTimeoutMillis: POOL_CONNECTION_TIMEOUT_MS,
  statement_timeout: STATEMENT_TIMEOUT_MS,
  idle_in_transaction_session_timeout: IDLE_IN_TRANSACTION_TIMEOUT_MS,
  application_name: "guantera-server",
});

pool.on("error", () => undefined);

type Executor = pg.Pool | pg.ClientBase;

const Db = {
  query: async <R extends QueryResultRow>(
    text: string,
    values?: readonly unknown[],
    executor?: Executor
  ): Promise<QueryResult<R>> => {
    try {
      return await (executor ?? pool).query<R>(
        text,
        values === undefined ? undefined : [...values]
      );
    } catch (error) {
      throw toDbError(error);
    }
  },

  transaction: async <T>(fn: (tx: Queryable) => Promise<TxOutcome<T>>): Promise<T> => {
    let client: pg.PoolClient;
    try {
      client = await pool.connect();
    } catch (error) {
      throw toDbError(error);
    }
    let broken = false;
    try {
      await client.query("BEGIN");
      const outcome = await fn({
        query: <R extends QueryResultRow>(text: string, values?: readonly unknown[]) =>
          Db.query<R>(text, values, client),
      });
      await client.query(outcome.commit ? "COMMIT" : "ROLLBACK");
      return outcome.value;
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch {
        broken = true;
      }
      throw toDbError(error);
    } finally {
      client.release(broken);
    }
  },

  close: async (): Promise<void> => {
    await pool.end();
  },
};

export default Db;
