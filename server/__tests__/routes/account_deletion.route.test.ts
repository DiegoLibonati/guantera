import { mkdtemp, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import MailService from "@/services/mail.service";
import PasswordResetService from "@/services/password_reset.service";
import PasswordService from "@/services/password.service";
import TombstoneService from "@/services/tombstone.service";

import { env } from "@/configs/env.config";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import {
  readVehicleCount,
  seedAccount,
  seedEmailChange,
  seedServices,
  seedSession,
  seedVehicle,
  sessionCookie,
} from "@tests/__mocks__/session.mock";

let app: GuanteraApp;
let passwordHash: string;

interface Seeded {
  accountId: string;
  cookie: string;
  other: string;
}

const seedFullAccount = async (): Promise<Seeded> => {
  const accountId = await seedAccount({ email: "ana@mail.com", passwordHash });
  await seedServices(await seedVehicle(accountId, "AB 123 CD"), 3);
  return {
    accountId,
    cookie: sessionCookie(await seedSession(accountId)),
    other: sessionCookie(await seedSession(accountId)),
  };
};

const deleteAccount = (
  cookie: string | undefined,
  password: string
): Promise<LightMyRequestResponse> => send(app, "POST", "/api/me/deletion", cookie, { password });

const countRows = async (table: string): Promise<number> => {
  const result = await runSql<{ count: number }>(`SELECT count(*)::int AS count FROM ${table}`);
  return result.rows[0]!.count;
};

const events = async (): Promise<string[]> => {
  const result = await runSql<{ event: string }>("SELECT event FROM activity_log ORDER BY id");
  return result.rows.map((row) => row.event);
};

const deleteTimes = async (count: number, cookie: string, password: string): Promise<number[]> => {
  const codes: number[] = [];
  await Array.from({ length: count }).reduce<Promise<void>>(async (previous) => {
    await previous;
    codes.push((await deleteAccount(cookie, password)).statusCode);
  }, Promise.resolve());
  return codes;
};

beforeAll(async () => {
  app = buildApp();
  await app.ready();
  passwordHash = await PasswordService.hash("auto1234");
});

afterAll(async () => {
  await app.close();
});

beforeEach(resetDatabase);

describe("POST /api/me/deletion", () => {
  it("borra la cuenta, el vehículo, los services y las sesiones en 3 sentencias (RN9)", async () => {
    const { cookie, other } = await seedFullAccount();
    const queries = countQueries();

    const response = await deleteAccount(cookie, "auto1234");

    expect(queries.count()).toBe(3);
    expect(response.statusCode).toBe(204);
    expect(String(response.headers["set-cookie"])).toMatch(/^guantera=;/);
    const counts = await Promise.all(
      ["accounts", "vehicles", "services", "sessions"].map((table) => countRows(table))
    );
    expect(counts).toEqual([0, 0, 0, 0]);
    const closed = await send(app, "GET", "/api/me", other);
    expect(closed.statusCode).toBe(401);
    expect(closed.json()).toEqual({ code: "sessionClosed" });
    expect(await events()).toEqual(["account_deleted"]);
  });

  it("con 3 vehículos borra todos sus vehículos y services, y la cuenta de Juan sigue igual (FR-010)", async () => {
    const { accountId, cookie } = await seedFullAccount();
    await seedServices(await seedVehicle(accountId, "A 123 BCD"), 2);
    await seedVehicle(accountId, "123 ABC");
    const juan = await seedAccount({ email: "juan@mail.com" });
    const juanVehicle = await seedVehicle(juan, "AB 123 CD");
    await seedServices(juanVehicle, 4);

    const response = await deleteAccount(cookie, "auto1234");

    expect(response.statusCode).toBe(204);
    const anaVehicles = await runSql("SELECT 1 FROM vehicles WHERE account_id = $1", [accountId]);
    expect(anaVehicles.rows).toEqual([]);
    const services = await runSql<{ vehicle_id: number; count: number }>(
      "SELECT vehicle_id, count(*)::int AS count FROM services GROUP BY vehicle_id"
    );
    expect(services.rows).toEqual([{ vehicle_id: juanVehicle, count: 4 }]);
    expect(await readVehicleCount(juan)).toEqual({ counter: 1, rows: 1 });
  });

  it("deja libre el email: no entra con la cuenta borrada y se puede crear otra sin datos", async () => {
    const { cookie } = await seedFullAccount();
    await deleteAccount(cookie, "auto1234");
    const confirmSpy = jest
      .spyOn(MailService, "sendConfirmationEmail")
      .mockResolvedValue(undefined);

    const login = await send(app, "POST", "/api/sessions", undefined, {
      email: "ana@mail.com",
      password: "auto1234",
    });
    const created = await send(app, "POST", "/api/accounts", undefined, {
      email: "ana@mail.com",
      password: "auto1234",
    });
    const token = (confirmSpy.mock.calls[0] as [string, string])[1];
    const confirmed = await send(app, "POST", "/api/accounts/confirmations", undefined, { token });
    const newCookie = String(confirmed.headers["set-cookie"]).split(";")[0]!;

    expect(login.statusCode).toBe(401);
    expect(login.json()).toEqual({ code: "invalidCredentials" });
    expect(created.statusCode).toBe(201);
    expect((await send(app, "GET", "/api/me", newCookie)).json()).toEqual({
      email: "ana@mail.com",
      vehicleCount: 0,
      page: 1,
      pageCount: 1,
      vehicles: [],
    });
  });

  it("vence el enlace de recuperación pedido antes (CL29)", async () => {
    const { cookie } = await seedFullAccount();
    const resetSpy = jest.spyOn(MailService, "sendPasswordResetEmail").mockResolvedValue(undefined);
    const deliver = jest.spyOn(PasswordResetService, "deliver");
    await send(app, "POST", "/api/password-resets/emails", undefined, { email: "ana@mail.com" });
    await deliver.mock.results[0]?.value;
    const token = (resetSpy.mock.calls[0] as [string, string])[1];

    await deleteAccount(cookie, "auto1234");

    const check = await send(app, "POST", "/api/password-resets/checks", undefined, { token });
    expect(check.statusCode).toBe(410);
  });

  it("con la contraseña incorrecta responde 403 wrongPassword y la cuenta sigue", async () => {
    const { cookie } = await seedFullAccount();
    const queries = countQueries();

    const response = await deleteAccount(cookie, "mala1234");

    expect(queries.count()).toBe(3);
    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({ code: "wrongPassword" });
    expect(await countRows("accounts")).toBe(1);
  });

  it("cuenta como intento de RN3: el quinto registra login_locked y el sexto responde 429 (CL30)", async () => {
    const { cookie } = await seedFullAccount();

    expect(await deleteTimes(5, cookie, "mala1234")).toEqual([403, 403, 403, 403, 403]);
    expect(await events()).toEqual([
      "login_failed",
      "login_failed",
      "login_failed",
      "login_failed",
      "login_locked",
    ]);
    const sixth = await deleteAccount(cookie, "auto1234");

    expect(sixth.statusCode).toBe(429);
    expect(sixth.json()).toEqual({ code: "tooManyAttempts" });
    expect(await countRows("accounts")).toBe(1);
  });

  it("con la cuenta bloqueada desde el inicio de sesión responde 429", async () => {
    const { cookie } = await seedFullAccount();
    await Promise.all(
      Array.from({ length: 5 }, () =>
        send(app, "POST", "/api/sessions", undefined, {
          email: "ana@mail.com",
          password: "mala1234",
        })
      )
    );

    expect((await deleteAccount(cookie, "auto1234")).statusCode).toBe(429);
    expect(await countRows("accounts")).toBe(1);
  });

  it("responde 400 invalidFields con la contraseña vacía y 401 noSession sin cookie", async () => {
    const { cookie } = await seedFullAccount();

    const empty = await deleteAccount(cookie, "");
    const noCookie = await deleteAccount(undefined, "auto1234");

    expect(empty.statusCode).toBe(400);
    expect(empty.json()).toEqual({
      code: "invalidFields",
      fields: { password: "passwordRequired" },
    });
    expect(noCookie.statusCode).toBe(401);
    expect(noCookie.json()).toEqual({ code: "noSession" });
  });

  it("con BACKUP_ENABLED escribe el tombstone antes de borrar", async () => {
    const { accountId, cookie } = await seedFullAccount();
    const directory = await mkdtemp(path.join(os.tmpdir(), "guantera-deletion-"));
    jest.replaceProperty(env, "BACKUP_DIR", directory);
    jest.replaceProperty(env, "BACKUP_ENABLED", true);

    expect((await deleteAccount(cookie, "auto1234")).statusCode).toBe(204);
    expect((await stat(path.join(directory, "tombstones", accountId))).isFile()).toBe(true);
  });

  it("borra el cambio de email pendiente, y su enlace deja de servir (CL6 de v6)", async () => {
    const { accountId, cookie } = await seedFullAccount();
    const token = await seedEmailChange(accountId, "ana.perez@mail.com");

    expect((await deleteAccount(cookie, "auto1234")).statusCode).toBe(204);

    expect(await countRows("email_changes")).toBe(0);
    const confirm = await send(app, "POST", "/api/email-changes/confirmations", undefined, {
      token,
    });
    expect(confirm.statusCode).toBe(410);
  });

  it("comparte el contador con Cambiar contraseña: 4 fallos aquí y 1 allá bloquean la cuenta (CA23 de v6)", async () => {
    const { cookie } = await seedFullAccount();

    expect(await deleteTimes(4, cookie, "mala1234")).toEqual([403, 403, 403, 403]);
    const change = await send(app, "PUT", "/api/me/password", cookie, {
      password: "mala1234",
      newPassword: "moto5678",
    });
    expect(change.statusCode).toBe(403);

    const response = await deleteAccount(cookie, "auto1234");

    expect(response.statusCode).toBe(429);
    expect(response.json()).toEqual({ code: "tooManyAttempts" });
    expect(await countRows("accounts")).toBe(1);
  });

  it("si el tombstone no se puede escribir responde 503 unavailable y no borra nada", async () => {
    const { cookie } = await seedFullAccount();
    jest.spyOn(TombstoneService, "write").mockRejectedValue(new Error("disco"));

    const response = await deleteAccount(cookie, "auto1234");

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ code: "unavailable" });
    expect(await countRows("accounts")).toBe(1);
    expect(await countRows("services")).toBe(3);
  });
});
