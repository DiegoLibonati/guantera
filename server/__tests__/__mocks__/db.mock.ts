import type { QueryResult, QueryResultRow } from "pg";

import Db from "@/configs/db.config";

export const resetDatabase = async (): Promise<void> => {
  await Db.query(
    "TRUNCATE accounts, sessions, vehicles, services, login_guards, email_sends, activity_log RESTART IDENTITY CASCADE"
  );
};

export const countQueries = (): { count: () => number } => {
  const spy = jest.spyOn(Db, "query");
  return { count: (): number => spy.mock.calls.length };
};

export const runSql = <R extends QueryResultRow = QueryResultRow>(
  text: string,
  values?: readonly unknown[]
): Promise<QueryResult<R>> => Db.query<R>(text, values);
