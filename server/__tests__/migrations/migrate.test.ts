import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import Migrator from "@/migrations/migrate";

import { runSql } from "@tests/__mocks__/db.mock";

describe("Migrator.migrate", () => {
  it("no aplica nada si ya está todo aplicado", async () => {
    expect(await Migrator.migrate()).toEqual([]);
  });

  it("registra las migraciones en schema_migrations", async () => {
    const result = await runSql<{ name: string }>("SELECT name FROM schema_migrations");

    expect(result.rows.map((row) => row.name)).toEqual(
      expect.arrayContaining(["0001_init.sql", "0002_email_sends_kind.sql"])
    );
  });

  it("deja email_sends con una fila por email y tipo de email", async () => {
    const result = await runSql<{ column_name: string }>(
      `SELECT a.attname AS column_name
      FROM pg_index i JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
      WHERE i.indrelid = 'email_sends'::regclass AND i.indisprimary
      ORDER BY a.attname`
    );

    expect(result.rows.map((row) => row.column_name)).toEqual(["email_key", "kind"]);
  });

  it("crea las 8 tablas", async () => {
    const result = await runSql<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
    );

    expect(result.rows.map((row) => row.table_name).toSorted()).toEqual([
      "accounts",
      "activity_log",
      "email_sends",
      "login_guards",
      "schema_migrations",
      "services",
      "sessions",
      "vehicles",
    ]);
  });

  it("si una migración falla, no queda aplicada ninguna de las pendientes", async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), "guantera-migrations-"));
    await writeFile(path.join(directory, "0001_a.sql"), "CREATE TABLE prueba_a (id int);");
    await writeFile(path.join(directory, "0002_b.sql"), "CREATE TABLEX prueba_b (id int);");
    await writeFile(path.join(directory, "notas.txt"), "no es una migración");

    await expect(Migrator.migrate(directory)).rejects.toThrow();

    const applied = await runSql<{ name: string }>(
      "SELECT name FROM schema_migrations WHERE name IN ('0001_a.sql', '0002_b.sql')"
    );
    const table = await runSql(
      "SELECT 1 FROM information_schema.tables WHERE table_name = 'prueba_a'"
    );
    expect(applied.rows).toEqual([]);
    expect(table.rows).toEqual([]);
    await rm(directory, { recursive: true });
  });
});
