import { createHash } from "node:crypto";

import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import MailService from "@/services/mail.service";

import { emailKeyHelper } from "@/helpers/email_key.helper";

import { env } from "@/configs/env.config";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { seedAccount, seedAccountWithSession } from "@tests/__mocks__/session.mock";

let app: GuanteraApp;
let sendSpy: jest.SpyInstance;

const post = (url: string, payload: unknown, cookie?: string): Promise<LightMyRequestResponse> =>
  app.inject({
    method: "POST",
    url,
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    payload: JSON.stringify(payload),
  });

const createAccount = (email: string, password = "auto1234"): Promise<LightMyRequestResponse> =>
  post("/api/accounts", { email, password });

const resend = (email: string): Promise<LightMyRequestResponse> =>
  post("/api/accounts/confirmation-emails", { email });

const confirm = (token: string, cookie?: string): Promise<LightMyRequestResponse> =>
  post("/api/accounts/confirmations", { token }, cookie);

const lastToken = (): string => {
  const call = sendSpy.mock.calls.at(-1) as [string, string] | undefined;
  if (!call) throw new Error("no se mandó ningún email");
  return call[1];
};

const emailKey = (email: string): Buffer => emailKeyHelper.compute(email, env.EMAIL_KEY_SECRET);

const ageSends = async (email: string, interval: string): Promise<void> => {
  await runSql(
    "UPDATE email_sends SET sent_at = ARRAY[now() - $2::interval] WHERE email_key = $1",
    [emailKey(email), interval]
  );
};

const countRows = async (table: string): Promise<number> => {
  const result = await runSql<{ count: number }>(`SELECT count(*)::int AS count FROM ${table}`);
  return result.rows[0]!.count;
};

const events = async (): Promise<{ event: string; email: string | null; ip: string | null }[]> => {
  const result = await runSql<{ event: string; email: string | null; ip: string | null }>(
    "SELECT event, email, host(ip) AS ip FROM activity_log ORDER BY id"
  );
  return result.rows;
};

beforeAll(async () => {
  app = buildApp();
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  await resetDatabase();
  sendSpy = jest.spyOn(MailService, "sendConfirmationEmail").mockResolvedValue(undefined);
});

describe("POST /api/accounts", () => {
  it("crea la cuenta sin confirmar, manda el email y no inicia sesión (CA2)", async () => {
    const response = await createAccount(" Ana@Mail.com ");

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({ email: "ana@mail.com" });
    expect(response.headers["set-cookie"]).toBeUndefined();
    const account = await runSql<{
      confirmed_at: string | null;
      link_purpose: string;
      link_token_hash: Buffer;
      lasts_24_hours: boolean;
      password_hash: string;
    }>(
      "SELECT confirmed_at, link_purpose, link_token_hash, link_expires_at - created_at = interval '24 hours' AS lasts_24_hours, password_hash FROM accounts WHERE email = 'ana@mail.com'"
    );
    const row = account.rows[0]!;
    expect(row.confirmed_at).toBeNull();
    expect(row.link_purpose).toBe("confirm");
    expect(row.lasts_24_hours).toBe(true);
    expect(row.password_hash).toMatch(/^\$argon2id\$/);
    expect(sendSpy).toHaveBeenCalledTimes(1);
    expect(sendSpy).toHaveBeenCalledWith("ana@mail.com", expect.any(String));
    expect(createHash("sha256").update(lastToken()).digest().equals(row.link_token_hash)).toBe(
      true
    );
    expect(await events()).toEqual([
      { event: "account_created", email: "ana@mail.com", ip: "127.0.0.1" },
    ]);
  });

  it.each([
    [
      { email: "", password: "" },
      { email: "emailRequired", password: "passwordRequired" },
    ],
    [
      { email: "ana@mail", password: "auto123" },
      { email: "emailInvalid", password: "passwordTooShort" },
    ],
    [{ email: "ana@mail.com", password: "a".repeat(65) }, { password: "passwordTooLong" }],
  ])("responde 400 invalidFields con %p", async (body, fields) => {
    const response = await post("/api/accounts", body);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: "invalidFields", fields });
    expect(sendSpy).not.toHaveBeenCalled();
  });

  it("acepta una contraseña de 64 caracteres", async () => {
    expect((await createAccount("ana@mail.com", "a".repeat(64))).statusCode).toBe(201);
  });

  it("responde 409 emailTaken con el email de una cuenta confirmada (CA4)", async () => {
    await seedAccount({ email: "ana@mail.com", passwordHash: "anterior" });

    const response = await createAccount("Ana@Mail.com");

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ code: "emailTaken" });
    expect(sendSpy).not.toHaveBeenCalled();
    const account = await runSql<{ password_hash: string; link_purpose: string | null }>(
      "SELECT password_hash, link_purpose FROM accounts"
    );
    expect(account.rows).toEqual([{ password_hash: "anterior", link_purpose: null }]);
  });

  it("reemplaza una cuenta sin confirmar con el mismo email (CL13)", async () => {
    await createAccount("ana@mail.com", "auto1234");
    const firstToken = lastToken();
    const before = await runSql<{
      id: string;
      password_hash: string;
      link_token_hash: Buffer;
      created_at: Date;
    }>("SELECT id, password_hash, link_token_hash, created_at FROM accounts");
    await ageSends("ana@mail.com", "2 minutes");
    await runSql("UPDATE accounts SET created_at = now() - interval '1 hour'");

    const response = await createAccount("ana@mail.com", "otra12345");

    expect(response.statusCode).toBe(201);
    const after = await runSql<{
      id: string;
      password_hash: string;
      link_token_hash: Buffer;
      fresh: boolean;
    }>(
      "SELECT id, password_hash, link_token_hash, created_at > now() - interval '1 minute' AS fresh FROM accounts"
    );
    expect(after.rows).toHaveLength(1);
    expect(after.rows[0]!.id).toBe(before.rows[0]!.id);
    expect(after.rows[0]!.password_hash).not.toBe(before.rows[0]!.password_hash);
    expect(after.rows[0]!.link_token_hash.equals(before.rows[0]!.link_token_hash)).toBe(false);
    expect(after.rows[0]!.fresh).toBe(true);
    expect((await confirm(firstToken)).statusCode).toBe(410);
  });

  it("responde 429 emailRateLimited con un envío de hace menos de un minuto (RN12)", async () => {
    await runSql(
      "INSERT INTO email_sends (email_key, kind, sent_at) VALUES ($1, 'confirm', ARRAY[now() - interval '30 seconds'])",
      [emailKey("ana@mail.com")]
    );

    const response = await createAccount("ana@mail.com");

    expect(response.statusCode).toBe(429);
    expect(response.json()).toEqual({ code: "emailRateLimited" });
    expect(sendSpy).not.toHaveBeenCalled();
    expect(await countRows("accounts")).toBe(0);
  });

  it("crea la cuenta aunque un email de recuperación haya salido hace menos de un minuto (RN12 por tipo)", async () => {
    await runSql(
      "INSERT INTO email_sends (email_key, kind, sent_at) VALUES ($1, 'reset', ARRAY[now() - interval '10 seconds'])",
      [emailKey("ana@mail.com")]
    );

    const response = await createAccount("ana@mail.com");

    expect(response.statusCode).toBe(201);
    expect(sendSpy).toHaveBeenCalledTimes(1);
  });

  it("responde 429 con 5 envíos en la última hora y 201 si el más viejo tiene 61 minutos", async () => {
    await runSql(
      "INSERT INTO email_sends (email_key, kind, sent_at) VALUES ($1, 'confirm', ARRAY[now() - interval '50 minutes', now() - interval '40 minutes', now() - interval '30 minutes', now() - interval '20 minutes', now() - interval '10 minutes'])",
      [emailKey("ana@mail.com")]
    );

    expect((await createAccount("ana@mail.com")).statusCode).toBe(429);

    await runSql("UPDATE email_sends SET sent_at[1] = now() - interval '61 minutes'");

    expect((await createAccount("ana@mail.com")).statusCode).toBe(201);
  });

  it("responde 503 emailUnavailable si el SMTP falla y devuelve la reserva", async () => {
    sendSpy.mockRejectedValueOnce(new Error("smtp"));
    const queries = countQueries();

    const response = await createAccount("ana@mail.com");

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ code: "emailUnavailable" });
    expect(queries.count()).toBe(4);
    expect(await countRows("email_sends")).toBe(0);
    expect((await events()).map((entry) => entry.event)).toEqual([
      "account_created",
      "email_failed",
    ]);
    expect((await createAccount("ana@mail.com")).statusCode).toBe(201);
  });

  it.each([
    [{ email: "ana@mail.com", password: "auto1234", extra: true }],
    [{ email: 1, password: "auto1234" }],
  ])("responde 400 invalidPayload con %p", async (body) => {
    const response = await post("/api/accounts", body);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: "invalidPayload" });
  });

  it("hace 3 sentencias", async () => {
    const queries = countQueries();

    await createAccount("ana@mail.com");

    expect(queries.count()).toBe(3);
  });
});

describe("POST /api/accounts/confirmation-emails", () => {
  it("manda un enlace nuevo a una cuenta sin confirmar y vence el anterior", async () => {
    await createAccount("ana@mail.com");
    const firstToken = lastToken();
    await ageSends("ana@mail.com", "2 minutes");
    const queries = countQueries();

    const response = await resend("Ana@Mail.com");

    expect(queries.count()).toBe(3);
    expect(response.statusCode).toBe(202);
    expect(response.json()).toEqual({ email: "ana@mail.com" });
    expect(sendSpy).toHaveBeenCalledTimes(2);
    expect(lastToken()).not.toBe(firstToken);
    expect((await events()).map((entry) => entry.event)).toEqual([
      "account_created",
      "confirmation_link_requested",
    ]);
    expect((await confirm(firstToken)).statusCode).toBe(410);
  });

  it.each([
    ["sin cuenta", (): Promise<void> => Promise.resolve()],
    [
      "con una cuenta confirmada",
      async (): Promise<void> => {
        await seedAccount({ email: "ana@mail.com" });
      },
    ],
  ])("responde 202 %s sin mandar nada", async (_case, setup) => {
    await setup();

    const response = await resend("ana@mail.com");

    expect(response.statusCode).toBe(202);
    expect(response.json()).toEqual({ email: "ana@mail.com" });
    expect(sendSpy).not.toHaveBeenCalled();
    expect(await countRows("email_sends")).toBe(0);
  });

  it("responde 429 enseguida después de crear la cuenta y el enlace anterior sigue (escenario 14)", async () => {
    await createAccount("ana@mail.com");
    const firstToken = lastToken();

    const response = await resend("ana@mail.com");

    expect(response.statusCode).toBe(429);
    expect(response.json()).toEqual({ code: "emailRateLimited" });
    expect((await confirm(firstToken)).statusCode).toBe(200);
  });

  it("con 3 pedidos a la vez, pasa uno solo", async () => {
    await createAccount("ana@mail.com");
    await ageSends("ana@mail.com", "2 minutes");
    sendSpy.mockClear();

    const responses = await Promise.all([
      resend("ana@mail.com"),
      resend("ana@mail.com"),
      resend("ana@mail.com"),
    ]);

    expect(responses.map((response) => response.statusCode).toSorted()).toEqual([202, 429, 429]);
    expect(sendSpy).toHaveBeenCalledTimes(1);
  });

  it("responde 503 emailUnavailable si el SMTP falla y devuelve la reserva", async () => {
    await createAccount("ana@mail.com");
    await ageSends("ana@mail.com", "2 minutes");
    sendSpy.mockRejectedValueOnce(new Error("smtp"));
    const queries = countQueries();

    const response = await resend("ana@mail.com");

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ code: "emailUnavailable" });
    expect(queries.count()).toBe(4);
    const sends = await runSql<{ count: number }>(
      "SELECT cardinality(sent_at) AS count FROM email_sends"
    );
    expect(sends.rows).toEqual([{ count: 1 }]);
  });
});

describe("POST /api/accounts/confirmations", () => {
  it("confirma la cuenta, abre una sesión y entra sin vehículo (CA2)", async () => {
    await createAccount("ana@mail.com");
    const queries = countQueries();

    const response = await confirm(lastToken());

    expect(queries.count()).toBe(1);
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ email: "ana@mail.com" });
    const cookie = String(response.headers["set-cookie"]).split(";")[0]!;
    expect(cookie).toMatch(/^guantera=[A-Za-z0-9_-]{43}$/);
    const account = await runSql<{ confirmed: boolean; link_purpose: string | null }>(
      "SELECT confirmed_at IS NOT NULL AS confirmed, link_purpose FROM accounts"
    );
    expect(account.rows).toEqual([{ confirmed: true, link_purpose: null }]);
    expect(await countRows("sessions")).toBe(1);
    expect((await events()).map((entry) => entry.event)).toEqual([
      "account_created",
      "account_confirmed",
    ]);
    const me = await app.inject({ method: "GET", url: "/api/me", headers: { cookie } });
    expect(me.json()).toEqual({
      email: "ana@mail.com",
      vehicleCount: 0,
      page: 1,
      pageCount: 1,
      vehicles: [],
    });
  });

  it("responde 410 con el mismo enlace otra vez", async () => {
    await createAccount("ana@mail.com");
    const token = lastToken();
    await confirm(token);

    const response = await confirm(token);

    expect(response.statusCode).toBe(410);
    expect(response.json()).toEqual({ code: "linkExpired" });
  });

  it("responde 410 con un enlace vencido (escenario 11)", async () => {
    await createAccount("ana@mail.com");
    await runSql("UPDATE accounts SET link_expires_at = now() - interval '1 minute'");

    expect((await confirm(lastToken())).statusCode).toBe(410);
  });

  it("acepta un enlace al que le falta un segundo para vencer", async () => {
    await createAccount("ana@mail.com");
    await runSql("UPDATE accounts SET link_expires_at = now() + interval '1 second'");

    expect((await confirm(lastToken())).statusCode).toBe(200);
  });

  it("responde 410 con el enlace de una cuenta eliminada (CL29)", async () => {
    await createAccount("ana@mail.com");
    await runSql("DELETE FROM accounts");

    expect((await confirm(lastToken())).statusCode).toBe(410);
  });

  it("responde 400 invalidPayload con un token mal armado", async () => {
    const response = await confirm("abc");

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: "invalidPayload" });
  });

  it("reemplaza la sesión de otra cuenta abierta en el dispositivo (CL15)", async () => {
    const other = await seedAccountWithSession("juan@mail.com");
    await createAccount("ana@mail.com");

    const response = await confirm(lastToken(), other.cookie);

    const cookie = String(response.headers["set-cookie"]).split(";")[0]!;
    expect(cookie).not.toBe(other.cookie);
    const me = await app.inject({ method: "GET", url: "/api/me", headers: { cookie } });
    expect(me.json()).toEqual({
      email: "ana@mail.com",
      vehicleCount: 0,
      page: 1,
      pageCount: 1,
      vehicles: [],
    });
  });
});
