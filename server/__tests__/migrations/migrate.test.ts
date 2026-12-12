import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import type { Queryable } from "@/types/db";

import Db from "@/configs/db.config";

import Migrator from "@/migrations/migrate";

import { runSql } from "@tests/__mocks__/db.mock";

const MIGRATIONS = path.resolve(process.cwd(), "migrations");

const readMigration = (name: string): Promise<string> =>
  readFile(path.join(MIGRATIONS, name), "utf8");

const expectSqlError = async (
  tx: Queryable,
  text: string,
  values: readonly unknown[],
  code: string
): Promise<void> => {
  await tx.query("SAVEPOINT intento");
  await expect(tx.query(text, values)).rejects.toMatchObject({ code });
  await tx.query("ROLLBACK TO SAVEPOINT intento");
};

describe("Migrator.migrate", () => {
  it("no aplica nada si ya está todo aplicado", async () => {
    expect(await Migrator.migrate()).toEqual([]);
  });

  it("registra las migraciones en schema_migrations", async () => {
    const result = await runSql<{ name: string }>("SELECT name FROM schema_migrations");

    expect(result.rows.map((row) => row.name)).toEqual(
      expect.arrayContaining([
        "0001_init.sql",
        "0002_email_sends_kind.sql",
        "0003_varios_vehiculos.sql",
        "0004_listas_paginadas.sql",
        "0005_mi_perfil.sql",
        "0006_kilometraje_actual.sql",
      ])
    );
  });

  it("crea el índice de services en el orden de la lista (RN3 de v5)", async () => {
    const result = await runSql<{ tablename: string; indexdef: string }>(
      "SELECT tablename, indexdef FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'services_vehicle_id_list_order_idx'"
    );

    expect(result.rows).toEqual([
      {
        tablename: "services",
        indexdef:
          "CREATE INDEX services_vehicle_id_list_order_idx ON public.services USING btree (vehicle_id, date DESC, km DESC, id DESC)",
      },
    ]);
  });

  it("registra 0004 una sola vez aunque el runner vuelva a correr", async () => {
    await Migrator.migrate();

    const result = await runSql<{ count: number }>(
      "SELECT count(*)::int AS count FROM schema_migrations WHERE name = '0004_listas_paginadas.sql'"
    );
    expect(result.rows).toEqual([{ count: 1 }]);
  });

  it("0004 no cambia las columnas ni las restricciones de services", async () => {
    const migrations = await Promise.all(
      [
        "0001_init.sql",
        "0002_email_sends_kind.sql",
        "0003_varios_vehiculos.sql",
        "0004_listas_paginadas.sql",
      ].map(readMigration)
    );
    const describeServices = async (tx: Queryable): Promise<unknown> => {
      const columns = await tx.query(
        "SELECT column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'migracion_v4' AND table_name = 'services' ORDER BY ordinal_position"
      );
      const constraints = await tx.query(
        "SELECT conname, contype, pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conrelid = 'migracion_v4.services'::regclass ORDER BY conname"
      );
      return { columns: columns.rows, constraints: constraints.rows };
    };

    await Db.transaction(async (tx) => {
      await tx.query("CREATE SCHEMA migracion_v4");
      await tx.query("SET LOCAL search_path TO migracion_v4");
      await tx.query(migrations.slice(0, 3).join("\n"));
      const before = await describeServices(tx);

      await tx.query(migrations[3]!);

      expect(await describeServices(tx)).toEqual(before);
      expect(before).toMatchObject({
        constraints: expect.arrayContaining([
          expect.objectContaining({ contype: "u", definition: "UNIQUE (vehicle_id, request_id)" }),
        ]),
      });
      return { commit: false, value: undefined };
    });
  });

  it("deja vehicles con una patente por cuenta y un requestId por cuenta, sin el máximo de uno (RN1, RN2)", async () => {
    const result = await runSql<{ conname: string }>(
      "SELECT conname FROM pg_constraint WHERE conrelid = 'vehicles'::regclass AND contype = 'u' ORDER BY conname"
    );

    expect(result.rows.map((row) => row.conname)).toEqual([
      "vehicles_account_id_plate_key",
      "vehicles_account_id_request_id_key",
    ]);
  });

  it("suma vehicles.request_id y accounts.vehicle_count con sus tipos", async () => {
    const result = await runSql<{
      table_name: string;
      column_name: string;
      data_type: string;
      is_nullable: string;
      column_default: string | null;
    }>(
      `SELECT table_name, column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND ((table_name = 'vehicles' AND column_name = 'request_id')
          OR (table_name = 'accounts' AND column_name = 'vehicle_count'))
      ORDER BY table_name`
    );

    expect(result.rows).toEqual([
      {
        table_name: "accounts",
        column_name: "vehicle_count",
        data_type: "smallint",
        is_nullable: "NO",
        column_default: "0",
      },
      {
        table_name: "vehicles",
        column_name: "request_id",
        data_type: "uuid",
        is_nullable: "NO",
        column_default: null,
      },
    ]);
  });

  it("pasa una base de v2 a 0003 sin perder el vehículo ni sus services (FR-011, SC-007)", async () => {
    const [init, kind, multiple] = await Promise.all([
      readMigration("0001_init.sql"),
      readMigration("0002_email_sends_kind.sql"),
      readMigration("0003_varios_vehiculos.sql"),
    ]);

    await Db.transaction(async (tx) => {
      await tx.query("CREATE SCHEMA migracion_v2");
      await tx.query("SET LOCAL search_path TO migracion_v2");
      await tx.query(init);
      await tx.query(kind);
      const accounts = await tx.query<{ id: string; email: string }>(
        "INSERT INTO accounts (email, password_hash, confirmed_at) VALUES ('ana@mail.com', 'x', now()), ('juan@mail.com', 'x', now()) RETURNING id, email"
      );
      const ana = accounts.rows.find((row) => row.email === "ana@mail.com")!.id;
      const juan = accounts.rows.find((row) => row.email === "juan@mail.com")!.id;
      const vehicle = await tx.query<{ id: number }>(
        "INSERT INTO vehicles (account_id, plate) VALUES ($1, 'AB 123 CD') RETURNING id",
        [ana]
      );
      const vehicleId = vehicle.rows[0]!.id;
      const services = await tx.query<{ id: number }>(
        "INSERT INTO services (vehicle_id, request_id, date, km, work_done) SELECT $1, gen_random_uuid(), DATE '2020-01-01' + i, i * 1000, 'Service ' || i FROM generate_series(1, 3) AS i RETURNING id",
        [vehicleId]
      );
      const serviceIds = services.rows.map((row) => row.id).toSorted((a, b) => a - b);

      await tx.query(multiple);

      const counts = await tx.query<{ id: string; vehicle_count: number }>(
        "SELECT id, vehicle_count FROM accounts"
      );
      expect(counts.rows.find((row) => row.id === ana)!.vehicle_count).toBe(1);
      expect(counts.rows.find((row) => row.id === juan)!.vehicle_count).toBe(0);
      const migrated = await tx.query<{ id: number; plate: string; has_request: boolean }>(
        "SELECT id, plate, request_id IS NOT NULL AS has_request FROM vehicles"
      );
      expect(migrated.rows).toEqual([{ id: vehicleId, plate: "AB 123 CD", has_request: true }]);
      const kept = await tx.query<{ id: number; vehicle_id: number }>(
        "SELECT id, vehicle_id FROM services ORDER BY id"
      );
      expect(kept.rows).toEqual(serviceIds.map((id) => ({ id, vehicle_id: vehicleId })));
      const second = await tx.query(
        "INSERT INTO vehicles (account_id, plate, request_id) VALUES ($1, 'AC 456 DE', gen_random_uuid()) RETURNING id",
        [ana]
      );
      expect(second.rows).toHaveLength(1);
      await expectSqlError(
        tx,
        "INSERT INTO vehicles (account_id, plate, request_id) VALUES ($1, 'AB 123 CD', gen_random_uuid())",
        [ana],
        "23505"
      );
      await expectSqlError(
        tx,
        "UPDATE accounts SET vehicle_count = 21 WHERE id = $1",
        [ana],
        "23514"
      );
      return { commit: false, value: undefined };
    });

    const leftover = await runSql(
      "SELECT 1 FROM information_schema.schemata WHERE schema_name = 'migracion_v2'"
    );
    expect(leftover.rows).toEqual([]);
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

  it("crea las 9 tablas", async () => {
    const result = await runSql<{ table_name: string }>(
      "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'"
    );

    expect(result.rows.map((row) => row.table_name).toSorted()).toEqual([
      "accounts",
      "activity_log",
      "email_changes",
      "email_sends",
      "login_guards",
      "schema_migrations",
      "services",
      "sessions",
      "vehicles",
    ]);
  });

  it("registra 0005 una sola vez aunque el runner vuelva a correr", async () => {
    await Migrator.migrate();

    const result = await runSql<{ count: number }>(
      "SELECT count(*)::int AS count FROM schema_migrations WHERE name = '0005_mi_perfil.sql'"
    );
    expect(result.rows).toEqual([{ count: 1 }]);
  });

  it("pasa una base de v5 a 0005 con email_changes, el tipo email_change y new_email, sin tocar lo de antes (FR-015, R1, R7)", async () => {
    const migrations = await Promise.all(
      [
        "0001_init.sql",
        "0002_email_sends_kind.sql",
        "0003_varios_vehiculos.sql",
        "0004_listas_paginadas.sql",
        "0005_mi_perfil.sql",
      ].map(readMigration)
    );
    const describeTables = async (tx: Queryable): Promise<unknown> => {
      const columns = await tx.query(
        "SELECT table_name, column_name, data_type, is_nullable, column_default FROM information_schema.columns WHERE table_schema = 'migracion_v5' AND table_name IN ('accounts', 'vehicles', 'services') ORDER BY table_name, ordinal_position"
      );
      const constraints = await tx.query(
        "SELECT conrelid::regclass::text AS table_name, conname, pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conrelid IN ('migracion_v5.accounts'::regclass, 'migracion_v5.vehicles'::regclass, 'migracion_v5.services'::regclass) ORDER BY 1, 2"
      );
      return { columns: columns.rows, constraints: constraints.rows };
    };
    const key = (byte: number): Buffer => Buffer.alloc(32, byte);

    await Db.transaction(async (tx) => {
      await tx.query("CREATE SCHEMA migracion_v5");
      await tx.query("SET LOCAL search_path TO migracion_v5");
      await tx.query(migrations.slice(0, 4).join("\n"));
      const account = await tx.query<{ id: string }>(
        "INSERT INTO accounts (email, password_hash, confirmed_at) VALUES ('ana@mail.com', 'x', now()) RETURNING id"
      );
      const ana = account.rows[0]!.id;
      const vehicle = await tx.query<{ id: number }>(
        "WITH a AS (UPDATE accounts SET vehicle_count = vehicle_count + 1 WHERE id = $1 RETURNING id) INSERT INTO vehicles (account_id, plate, request_id) SELECT id, 'AB 123 CD', gen_random_uuid() FROM a RETURNING id",
        [ana]
      );
      await tx.query(
        "INSERT INTO services (vehicle_id, request_id, date, km, work_done) SELECT $1, gen_random_uuid(), DATE '2020-01-01' + i, i * 1000, 'Service ' || i FROM generate_series(1, 3) AS i",
        [vehicle.rows[0]!.id]
      );
      await tx.query(
        "INSERT INTO email_sends (email_key, kind, sent_at) VALUES ($1, 'confirm', ARRAY[now()]), ($2, 'reset', ARRAY[now()])",
        [key(1), key(2)]
      );
      await tx.query(
        "INSERT INTO activity_log (event, email) VALUES ('account_created', 'ana@mail.com'), ('login_succeeded', 'ana@mail.com')"
      );
      const sendsBefore = await tx.query(
        "SELECT email_key, kind, sent_at FROM email_sends ORDER BY kind"
      );
      const before = await describeTables(tx);

      await tx.query(migrations[4]!);

      expect(await describeTables(tx)).toEqual(before);
      const counter = await tx.query("SELECT vehicle_count FROM accounts WHERE id = $1", [ana]);
      expect(counter.rows).toEqual([{ vehicle_count: 1 }]);
      const columns = await tx.query(
        "SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_schema = 'migracion_v5' AND table_name = 'email_changes' ORDER BY ordinal_position"
      );
      expect(columns.rows).toEqual([
        { column_name: "account_id", data_type: "uuid", is_nullable: "NO" },
        { column_name: "email", data_type: "text", is_nullable: "NO" },
        { column_name: "token_hash", data_type: "bytea", is_nullable: "NO" },
        { column_name: "expires_at", data_type: "timestamp with time zone", is_nullable: "NO" },
      ]);
      const constraints = await tx.query<{ definition: string }>(
        "SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conrelid = 'migracion_v5.email_changes'::regclass AND contype <> 'n' ORDER BY 1"
      );
      expect(constraints.rows.map((row) => row.definition).toSorted()).toEqual(
        [
          "CHECK ((char_length(email) <= 254))",
          "CHECK ((octet_length(token_hash) = 32))",
          "FOREIGN KEY (account_id) REFERENCES accounts(id) ON DELETE CASCADE",
          "PRIMARY KEY (account_id)",
          "UNIQUE (token_hash)",
        ].toSorted()
      );
      const index = await tx.query(
        "SELECT indexdef FROM pg_indexes WHERE schemaname = 'migracion_v5' AND indexname = 'email_changes_expires_at_idx'"
      );
      expect(index.rows).toEqual([
        {
          indexdef:
            "CREATE INDEX email_changes_expires_at_idx ON migracion_v5.email_changes USING btree (expires_at)",
        },
      ]);

      await tx.query(
        "INSERT INTO email_changes (account_id, email, token_hash, expires_at) VALUES ($1, 'ana.perez@mail.com', $2, now() + interval '24 hours')",
        [ana, key(3)]
      );
      await expectSqlError(
        tx,
        "INSERT INTO email_changes (account_id, email, token_hash, expires_at) VALUES ($1, 'otro@mail.com', $2, now())",
        [ana, key(4)],
        "23505"
      );

      await tx.query(
        "INSERT INTO email_sends (email_key, kind, sent_at) VALUES ($1, 'email_change', ARRAY[now()])",
        [key(5)]
      );
      await tx.query(
        "INSERT INTO email_sends (email_key, kind, sent_at) VALUES ($1, 'confirm', ARRAY[now()]), ($1, 'reset', ARRAY[now()])",
        [key(6)]
      );
      await expectSqlError(
        tx,
        "INSERT INTO email_sends (email_key, kind, sent_at) VALUES ($1, 'otro', ARRAY[now()])",
        [key(7)],
        "23514"
      );
      const sendsAfter = await tx.query(
        "SELECT email_key, kind, sent_at FROM email_sends WHERE email_key IN ($1, $2) ORDER BY kind",
        [key(1), key(2)]
      );
      expect(sendsAfter.rows).toEqual(sendsBefore.rows);

      const log = await tx.query("SELECT event, new_email FROM activity_log ORDER BY id");
      expect(log.rows).toEqual([
        { event: "account_created", new_email: null },
        { event: "login_succeeded", new_email: null },
      ]);
      await tx.query(
        "INSERT INTO activity_log (event, email, new_email) VALUES ('email_change_requested', 'ana@mail.com', 'ana.perez@mail.com'), ('email_changed', 'ana@mail.com', 'ana.perez@mail.com'), ('password_changed', 'ana@mail.com', NULL)"
      );
      await expectSqlError(
        tx,
        "INSERT INTO activity_log (event, email, new_email) VALUES ('email_changed', 'ana@mail.com', NULL)",
        [],
        "23514"
      );
      await expectSqlError(
        tx,
        "INSERT INTO activity_log (event, email, new_email) VALUES ('email_change_requested', 'ana@mail.com', NULL)",
        [],
        "23514"
      );
      await expectSqlError(
        tx,
        "INSERT INTO activity_log (event, email, new_email) VALUES ('login_failed', 'ana@mail.com', 'ana.perez@mail.com')",
        [],
        "23514"
      );
      await expectSqlError(
        tx,
        "INSERT INTO activity_log (event, email, new_email) VALUES ('password_changed', 'ana@mail.com', 'ana.perez@mail.com')",
        [],
        "23514"
      );
      await expectSqlError(
        tx,
        "INSERT INTO activity_log (event, email) VALUES ('email_eliminado', 'ana@mail.com')",
        [],
        "23514"
      );

      await tx.query("DELETE FROM accounts WHERE id = $1", [ana]);
      const changes = await tx.query("SELECT 1 FROM email_changes");
      expect(changes.rows).toEqual([]);
      return { commit: false, value: undefined };
    });

    const leftover = await runSql(
      "SELECT 1 FROM information_schema.schemata WHERE schema_name = 'migracion_v5'"
    );
    expect(leftover.rows).toEqual([]);
  });

  it("registra 0006 una sola vez aunque el runner vuelva a correr", async () => {
    await Migrator.migrate();

    const result = await runSql<{ count: number }>(
      "SELECT count(*)::int AS count FROM schema_migrations WHERE name = '0006_kilometraje_actual.sql'"
    );
    expect(result.rows).toEqual([{ count: 1 }]);
  });

  it("pasa una base de v8 a 0006 con el kilometraje del service de más kilómetros, sin tocar lo de antes (CA12, CL10, FR-008)", async () => {
    const migrations = await Promise.all(
      [
        "0001_init.sql",
        "0002_email_sends_kind.sql",
        "0003_varios_vehiculos.sql",
        "0004_listas_paginadas.sql",
        "0005_mi_perfil.sql",
        "0006_kilometraje_actual.sql",
      ].map(readMigration)
    );

    await Db.transaction(async (tx) => {
      await tx.query("CREATE SCHEMA migracion_v8");
      await tx.query("SET LOCAL search_path TO migracion_v8");
      await tx.query(migrations.slice(0, 5).join("\n"));
      const account = await tx.query<{ id: string }>(
        "INSERT INTO accounts (email, password_hash, confirmed_at) VALUES ('ana@mail.com', 'x', now()) RETURNING id"
      );
      const ana = account.rows[0]!.id;
      const addVehicle = async (plate: string): Promise<number> => {
        const vehicle = await tx.query<{ id: number }>(
          "WITH a AS (UPDATE accounts SET vehicle_count = vehicle_count + 1 WHERE id = $1 RETURNING id) INSERT INTO vehicles (account_id, plate, request_id) SELECT id, $2, gen_random_uuid() FROM a RETURNING id",
          [ana, plate]
        );
        return vehicle.rows[0]!.id;
      };
      const tied = await addVehicle("AD 789 GH");
      const highest = await addVehicle("AB 123 CD");
      const empty = await addVehicle("A 123 BCD");
      await tx.query(
        `INSERT INTO services (vehicle_id, request_id, date, km, work_done) VALUES
          ($1, gen_random_uuid(), '2026-01-10', 30000, 'Cambio de aceite'),
          ($1, gen_random_uuid(), '2026-03-15', 45000, 'Cambio de pastillas'),
          ($1, gen_random_uuid(), '2026-04-20', 45000, 'Rotación de cubiertas'),
          ($2, gen_random_uuid(), '2025-05-01', 60000, 'Cambio de correa'),
          ($2, gen_random_uuid(), '2026-02-01', 50000, 'Cambio de aceite')`,
        [tied, highest]
      );
      const snapshot = async (): Promise<unknown> => {
        const accounts = await tx.query("SELECT id, vehicle_count FROM accounts ORDER BY id");
        const vehicles = await tx.query(
          "SELECT id, account_id, plate, request_id FROM vehicles ORDER BY id"
        );
        const services = await tx.query(
          "SELECT id, vehicle_id, request_id, date, km, work_done, cost_cents FROM services ORDER BY id"
        );
        return { accounts: accounts.rows, vehicles: vehicles.rows, services: services.rows };
      };
      const before = await snapshot();

      await tx.query(migrations[5]!);

      expect(await snapshot()).toEqual(before);
      const mileage = await tx.query(
        "SELECT plate, current_km, current_km_date FROM vehicles ORDER BY id"
      );
      expect(mileage.rows).toEqual([
        { plate: "AD 789 GH", current_km: 45000, current_km_date: "2026-04-20" },
        { plate: "AB 123 CD", current_km: 60000, current_km_date: "2025-05-01" },
        { plate: "A 123 BCD", current_km: null, current_km_date: null },
      ]);
      const counter = await tx.query("SELECT vehicle_count FROM accounts WHERE id = $1", [ana]);
      expect(counter.rows).toEqual([{ vehicle_count: 3 }]);

      await expectSqlError(
        tx,
        "UPDATE vehicles SET current_km = 1000 WHERE id = $1",
        [empty],
        "23514"
      );
      await expectSqlError(
        tx,
        "UPDATE vehicles SET current_km_date = '2026-12-08' WHERE id = $1",
        [empty],
        "23514"
      );
      await expectSqlError(
        tx,
        "UPDATE vehicles SET current_km = NULL WHERE id = $1",
        [tied],
        "23514"
      );
      await expectSqlError(
        tx,
        "UPDATE vehicles SET current_km = -1, current_km_date = '2026-12-08' WHERE id = $1",
        [empty],
        "23514"
      );
      await expectSqlError(
        tx,
        "UPDATE vehicles SET current_km = 2000001, current_km_date = '2026-12-08' WHERE id = $1",
        [empty],
        "23514"
      );
      await expectSqlError(
        tx,
        "UPDATE vehicles SET current_km = 1000, current_km_date = '1899-12-31' WHERE id = $1",
        [empty],
        "23514"
      );
      const pair = await tx.query<{ definition: string }>(
        "SELECT pg_get_constraintdef(oid) AS definition FROM pg_constraint WHERE conrelid = 'migracion_v8.vehicles'::regclass AND conname = 'vehicles_current_km_pair_check'"
      );
      expect(pair.rows).toEqual([
        { definition: "CHECK (((current_km IS NULL) = (current_km_date IS NULL)))" },
      ]);
      await tx.query(
        "UPDATE vehicles SET current_km = 0, current_km_date = '1900-01-01' WHERE id = $1",
        [empty]
      );
      await tx.query(
        "UPDATE vehicles SET current_km = 2000000, current_km_date = '2026-12-08' WHERE id = $1",
        [empty]
      );
      return { commit: false, value: undefined };
    });

    const leftover = await runSql(
      "SELECT 1 FROM information_schema.schemata WHERE schema_name = 'migracion_v8'"
    );
    expect(leftover.rows).toEqual([]);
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
