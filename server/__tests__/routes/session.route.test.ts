import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import PasswordService from "@/services/password.service";

import { emailKeyHelper } from "@/helpers/email_key.helper";

import { env } from "@/configs/env.config";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { seedAccount } from "@tests/__mocks__/session.mock";

let app: GuanteraApp;
let passwordHash: string;

const login = (email: string, password: string): Promise<LightMyRequestResponse> =>
  app.inject({
    method: "POST",
    url: "/api/sessions",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify({ email, password }),
  });

const loginTimes = async (count: number, email: string, password: string): Promise<number[]> => {
  const codes: number[] = [];
  await Array.from({ length: count }).reduce<Promise<void>>(async (previous) => {
    await previous;
    codes.push((await login(email, password)).statusCode);
  }, Promise.resolve());
  return codes;
};

const cookieOf = (response: LightMyRequestResponse): string =>
  String(response.headers["set-cookie"]).split(";")[0]!;

const countRows = async (table: string): Promise<number> => {
  const result = await runSql<{ count: number }>(`SELECT count(*)::int AS count FROM ${table}`);
  return result.rows[0]!.count;
};

const guard = async (): Promise<{ failed_count: number; locked: boolean } | undefined> => {
  const result = await runSql<{ failed_count: number; locked: boolean }>(
    "SELECT failed_count, locked_until IS NOT NULL AS locked FROM login_guards"
  );
  return result.rows[0];
};

const events = async (): Promise<string[]> => {
  const result = await runSql<{ event: string }>("SELECT event FROM activity_log ORDER BY id");
  return result.rows.map((row) => row.event);
};

beforeAll(async () => {
  app = buildApp();
  await app.ready();
  passwordHash = await PasswordService.hash("auto1234");
});

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  await resetDatabase();
});

describe("POST /api/sessions", () => {
  beforeEach(async () => {
    await seedAccount({ email: "ana@mail.com", passwordHash });
  });

  it("inicia sesión con el email normalizado y la contraseña correcta", async () => {
    const queries = countQueries();

    const response = await login(" Ana@Mail.com ", "auto1234");

    expect(queries.count()).toBe(2);
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ email: "ana@mail.com" });
    expect(String(response.headers["set-cookie"])).toMatch(
      /^guantera=[A-Za-z0-9_-]{43}; Max-Age=34560000; Path=\/; HttpOnly; SameSite=Lax$/
    );
    expect(await countRows("sessions")).toBe(1);
    expect(await countRows("login_guards")).toBe(0);
    const log = await runSql<{ event: string; ip: string }>(
      "SELECT event, host(ip) AS ip FROM activity_log"
    );
    expect(log.rows).toEqual([{ event: "login_succeeded", ip: "127.0.0.1" }]);
    const me = await app.inject({
      method: "GET",
      url: "/api/me",
      headers: { cookie: cookieOf(response) },
    });
    expect(me.json()).toEqual({
      email: "ana@mail.com",
      vehicleCount: 0,
      page: 1,
      pageCount: 1,
      vehicles: [],
    });
  });

  it("responde 401 invalidCredentials con otra contraseña en 2 sentencias", async () => {
    const queries = countQueries();

    const response = await login("ana@mail.com", "Auto1234");

    expect(queries.count()).toBe(2);
    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ code: "invalidCredentials" });
  });

  it("responde 401 con un email sin cuenta y verifica un hash falso (CA7)", async () => {
    const dummy = jest.spyOn(PasswordService, "verifyAgainstDummy");

    const response = await login("juan@mail.com", "auto1234");

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ code: "invalidCredentials" });
    expect(dummy).toHaveBeenCalledTimes(1);
  });

  it("responde 403 emailNotConfirmed con la contraseña correcta de una cuenta sin confirmar", async () => {
    await seedAccount({ email: "juan@mail.com", passwordHash, confirmed: false });

    const response = await login("juan@mail.com", "auto1234");

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({ code: "emailNotConfirmed", email: "juan@mail.com" });
    expect(await countRows("sessions")).toBe(0);
    expect(await countRows("login_guards")).toBe(0);
  });

  it("responde 401 con la contraseña incorrecta de una cuenta sin confirmar", async () => {
    await seedAccount({ email: "juan@mail.com", passwordHash, confirmed: false });

    expect((await login("juan@mail.com", "otra12345")).statusCode).toBe(401);
  });

  it.each([
    ["", "auto1234", { email: "emailRequired" }],
    ["ana@mail", "auto1234", { email: "emailInvalid" }],
    ["ana@mail.com", "", { password: "passwordRequired" }],
  ])("responde 400 invalidFields con %p y %p", async (email, password, fields) => {
    const response = await login(email, password);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: "invalidFields", fields });
  });

  it("no controla el largo de la contraseña al iniciar sesión", async () => {
    expect((await login("ana@mail.com", "auto123")).statusCode).toBe(401);
  });

  it("bloquea después de 5 intentos fallidos sin alargar el bloqueo (CA8)", async () => {
    expect(await loginTimes(5, "ana@mail.com", "mala1234")).toEqual([401, 401, 401, 401, 401]);
    expect(await events()).toEqual([
      "login_failed",
      "login_failed",
      "login_failed",
      "login_failed",
      "login_locked",
    ]);
    const before = await runSql<{ locked_until: Date }>("SELECT locked_until FROM login_guards");
    const queries = countQueries();

    const response = await login("ana@mail.com", "auto1234");

    expect(queries.count()).toBe(1);
    expect(response.statusCode).toBe(429);
    expect(response.json()).toEqual({ code: "tooManyAttempts" });
    const after = await runSql<{ locked_until: Date }>("SELECT locked_until FROM login_guards");
    expect(after.rows).toEqual(before.rows);
    expect(await guard()).toEqual({ failed_count: 5, locked: true });
  });

  it("deja entrar cuando vence el bloqueo y borra la fila", async () => {
    await runSql(
      "INSERT INTO login_guards (email_key, failed_count, locked_until) SELECT $1, 5, now() - interval '1 second'",
      [emailKeyHelper.compute("ana@mail.com", env.EMAIL_KEY_SECRET)]
    );

    expect((await login("ana@mail.com", "auto1234")).statusCode).toBe(200);
    expect(await countRows("login_guards")).toBe(0);
  });

  it("vuelve el contador a 0 al entrar bien", async () => {
    await loginTimes(4, "ana@mail.com", "mala1234");
    expect((await login("ana@mail.com", "auto1234")).statusCode).toBe(200);
    expect(await loginTimes(4, "ana@mail.com", "mala1234")).toEqual([401, 401, 401, 401]);
    expect(await guard()).toEqual({ failed_count: 4, locked: false });
  });

  it("también bloquea un email sin cuenta (CL18)", async () => {
    await loginTimes(5, "juan@mail.com", "mala1234");

    expect((await login("juan@mail.com", "mala1234")).statusCode).toBe(429);
  });

  it("con 10 intentos fallidos a la vez, verifica solo 5", async () => {
    const verify = jest.spyOn(PasswordService, "verify");
    const dummy = jest.spyOn(PasswordService, "verifyAgainstDummy");

    const responses = await Promise.all(
      Array.from({ length: 10 }, () => login("ana@mail.com", "mala1234"))
    );

    const codes = responses.map((response) => response.statusCode);
    expect(codes.filter((code) => code === 401)).toHaveLength(5);
    expect(codes.filter((code) => code === 429)).toHaveLength(5);
    expect(verify.mock.calls.length + dummy.mock.calls.length).toBe(5);
  });

  it("con la cuenta bloqueada, una sesión de antes sigue entrando", async () => {
    const cookie = cookieOf(await login("ana@mail.com", "auto1234"));
    await loginTimes(6, "ana@mail.com", "mala1234");

    const me = await app.inject({ method: "GET", url: "/api/me", headers: { cookie } });

    expect(me.statusCode).toBe(200);
  });
});
