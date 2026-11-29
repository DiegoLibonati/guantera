import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

import Db from "@/configs/db.config";

import { MIGRATION_LOCK_KEY } from "@/constants/vars.constant";

const MIGRATION_FILE = /^[0-9]{4}_[a-z0-9_]+\.sql$/;

const Migrator = {
  migrate: async (directory = path.resolve(process.cwd(), "migrations")): Promise<string[]> => {
    const names = (await readdir(directory)).filter((name) => MIGRATION_FILE.test(name)).toSorted();
    return Db.transaction(async (tx) => {
      await tx.query("SELECT pg_advisory_xact_lock($1)", [MIGRATION_LOCK_KEY]);
      await tx.query(
        "CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())"
      );
      const applied = await tx.query<{ name: string }>("SELECT name FROM schema_migrations");
      const done = new Set(applied.rows.map((row) => row.name));
      const pending = names.filter((name) => !done.has(name));
      if (pending.length === 0) return { commit: true, value: [] };
      const contents = await Promise.all(
        pending.map((name) => readFile(path.join(directory, name), "utf8"))
      );
      await tx.query(contents.join("\n"));
      await tx.query("INSERT INTO schema_migrations (name) SELECT unnest($1::text[])", [pending]);
      return { commit: true, value: pending };
    });
  },
};

export default Migrator;
