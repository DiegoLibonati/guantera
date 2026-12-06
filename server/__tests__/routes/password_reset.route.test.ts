import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import MailService from "@/services/mail.service";
import PasswordResetService from "@/services/password_reset.service";
import PasswordService from "@/services/password.service";

import { emailKeyHelper } from "@/helpers/email_key.helper";

import { env } from "@/configs/env.config";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import {
  seedAccount,
  seedEmailChange,
  seedSession,
  sessionCookie,
} from "@tests/__mocks__/session.mock";

let app: GuanteraApp;
let passwordHash: string;
let sendSpy: jest.SpyInstance;
let deliverSpy: jest.SpyInstance;

const post = (url: string, payload: unknown, cookie?: string): Promise<LightMyRequestResponse> =>
  app.inject({
    method: "POST",
    url,
    headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
    payload: JSON.stringify(payload),
  });

const requestLink = async (email: string): Promise<LightMyRequestResponse> => {
  const response = await post("/api/password-resets/emails", { email });
  const delivery = deliverSpy.mock.results.at(-1)?.value as Promise<void> | undefined;
  await delivery;
  return response;
};

const lastToken = (): string => {
  const call = sendSpy.mock.calls.at(-1) as [string, string] | undefined;
  if (!call) throw new Error("no se mandó ningún email");
  return call[1];
};

const check = (token: string): Promise<LightMyRequestResponse> =>
  post("/api/password-resets/checks", { token });

const reset = (token: string, password: string, cookie?: string): Promise<LightMyRequestResponse> =>
  post("/api/password-resets", { token, password }, cookie);

const login = (password: string): Promise<LightMyRequestResponse> =>
  post("/api/sessions", { email: "ana@mail.com", password });

const ageSends = async (interval: string): Promise<void> => {
  await runSql("UPDATE email_sends SET sent_at = ARRAY[now() - $1::interval]", [interval]);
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
  sendSpy = jest.spyOn(MailService, "sendPasswordResetEmail").mockResolvedValue(undefined);
  deliverSpy = jest.spyOn(PasswordResetService, "deliver");
});

describe("POST /api/password-resets/emails", () => {
  it("manda un enlace de 1 hora a una cuenta confirmada y responde 202 sin cuerpo (CA9)", async () => {
    await seedAccount({ email: "ana@mail.com", passwordHash });
    const queries = countQueries();

    const response = await post("/api/password-resets/emails", { email: "Ana@Mail.com" });

    expect(queries.count()).toBe(3);
    await deliverSpy.mock.results[0]?.value;
    expect(response.statusCode).toBe(202);
    expect(response.body).toBe("");
    const account = await runSql<{ link_purpose: string; lasts_1_hour: boolean }>(
      "SELECT link_purpose, link_expires_at BETWEEN now() + interval '59 minutes' AND now() + interval '1 hour' AS lasts_1_hour FROM accounts"
    );
    expect(account.rows).toEqual([{ link_purpose: "reset", lasts_1_hour: true }]);
    expect(await events()).toEqual(["reset_link_requested"]);
    expect(sendSpy).toHaveBeenCalledWith("ana@mail.com", expect.any(String));
    expect((await check(lastToken())).statusCode).toBe(204);
  });

  it.each([
    ["un email sin cuenta", async (): Promise<void> => Promise.resolve()],
    [
      "una cuenta sin confirmar",
      async (): Promise<void> => {
        await seedAccount({ email: "ana@mail.com", passwordHash, confirmed: false });
      },
    ],
  ])("responde 202 igual con %s y no manda nada (CL2, CL14)", async (_case, setup) => {
    await setup();

    const response = await requestLink("ana@mail.com");

    expect(response.statusCode).toBe(202);
    expect(sendSpy).not.toHaveBeenCalled();
  });

  it("al pedirlo dos veces solo vale el último enlace (CL3)", async () => {
    await seedAccount({ email: "ana@mail.com", passwordHash });
    await requestLink("ana@mail.com");
    const first = lastToken();
    await ageSends("2 minutes");

    await requestLink("ana@mail.com");

    expect((await check(first)).statusCode).toBe(410);
    expect((await check(lastToken())).statusCode).toBe(204);
  });

  it("con un envío de hace menos de un minuto responde 202 sin mandar y el enlace anterior sigue (RN12, CL31)", async () => {
    await seedAccount({ email: "ana@mail.com", passwordHash });
    await requestLink("ana@mail.com");
    const first = lastToken();

    const response = await requestLink("ana@mail.com");

    expect(response.statusCode).toBe(202);
    expect(sendSpy).toHaveBeenCalledTimes(1);
    expect((await check(first)).statusCode).toBe(204);
  });

  it("manda el enlace aunque el email de confirmación haya salido hace menos de un minuto (RN12 por tipo)", async () => {
    await seedAccount({ email: "ana@mail.com", passwordHash });
    await runSql(
      "INSERT INTO email_sends (email_key, kind, sent_at) VALUES ($1, 'confirm', ARRAY[now() - interval '10 seconds'])",
      [emailKeyHelper.compute("ana@mail.com", env.EMAIL_KEY_SECRET)]
    );

    const response = await requestLink("ana@mail.com");

    expect(response.statusCode).toBe(202);
    expect(sendSpy).toHaveBeenCalledTimes(1);
    expect(await events()).toEqual(["reset_link_requested"]);
    const sends = await runSql<{ kind: string; count: number }>(
      "SELECT kind, cardinality(sent_at) AS count FROM email_sends ORDER BY kind"
    );
    expect(sends.rows).toEqual([
      { kind: "confirm", count: 1 },
      { kind: "reset", count: 1 },
    ]);
  });

  it("no manda más de 5 enlaces de recuperación en una hora (RN12)", async () => {
    await seedAccount({ email: "ana@mail.com", passwordHash });
    await runSql(
      "INSERT INTO email_sends (email_key, kind, sent_at) VALUES ($1, 'reset', ARRAY[now() - interval '50 minutes', now() - interval '40 minutes', now() - interval '30 minutes', now() - interval '20 minutes', now() - interval '10 minutes'])",
      [emailKeyHelper.compute("ana@mail.com", env.EMAIL_KEY_SECRET)]
    );

    const response = await requestLink("ana@mail.com");

    expect(response.statusCode).toBe(202);
    expect(sendSpy).not.toHaveBeenCalled();
  });

  it("si el SMTP falla, devuelve la reserva y registra email_failed", async () => {
    await seedAccount({ email: "ana@mail.com", passwordHash });
    sendSpy.mockRejectedValueOnce(new Error("smtp"));

    await requestLink("ana@mail.com");

    const sends = await runSql("SELECT 1 FROM email_sends WHERE email_key = $1", [
      emailKeyHelper.compute("ana@mail.com", env.EMAIL_KEY_SECRET),
    ]);
    expect(sends.rows).toEqual([]);
    expect(await events()).toEqual(["reset_link_requested", "email_failed"]);
  });

  it("responde 400 invalidFields con el email vacío", async () => {
    const response = await post("/api/password-resets/emails", { email: "" });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: "invalidFields", fields: { email: "emailRequired" } });
  });
});

describe("POST /api/password-resets/checks", () => {
  beforeEach(async () => {
    await seedAccount({ email: "ana@mail.com", passwordHash });
  });

  it("responde 204 con un enlace vigente, en 1 sentencia, sin gastarlo", async () => {
    await requestLink("ana@mail.com");
    const queries = countQueries();

    expect((await check(lastToken())).statusCode).toBe(204);
    expect(queries.count()).toBe(1);
    expect((await check(lastToken())).statusCode).toBe(204);
  });

  it("responde 410 con un enlace vencido", async () => {
    await requestLink("ana@mail.com");
    await runSql("UPDATE accounts SET link_expires_at = now() - interval '1 minute'");

    const response = await check(lastToken());

    expect(response.statusCode).toBe(410);
    expect(response.json()).toEqual({ code: "linkExpired" });
  });

  it("responde 410 con un enlace ya usado", async () => {
    await requestLink("ana@mail.com");
    await reset(lastToken(), "nueva1234");

    expect((await check(lastToken())).statusCode).toBe(410);
  });
});

describe("POST /api/password-resets", () => {
  beforeEach(async () => {
    await seedAccount({ email: "ana@mail.com", passwordHash });
  });

  it("guarda la contraseña nueva, borra la cookie y cierra todas las sesiones (CA11, RN4)", async () => {
    const accountId = (await runSql<{ id: string }>("SELECT id FROM accounts")).rows[0]!.id;
    const oldCookie = sessionCookie(await seedSession(accountId));
    await requestLink("ana@mail.com");
    const queries = countQueries();

    const response = await reset(lastToken(), "nueva1234", oldCookie);

    expect(queries.count()).toBe(2);
    expect(response.statusCode).toBe(204);
    expect(String(response.headers["set-cookie"])).toMatch(/^guantera=;/);
    expect((await login("nueva1234")).statusCode).toBe(200);
    expect((await login("auto1234")).statusCode).toBe(401);
    const me = await app.inject({ method: "GET", url: "/api/me", headers: { cookie: oldCookie } });
    expect(me.statusCode).toBe(401);
    expect(me.json()).toEqual({ code: "sessionClosed" });
    expect(await events()).toContain("password_reset");
  });

  it("el mismo enlace otra vez responde 410 en 1 sentencia, sin calcular el hash (CA10)", async () => {
    await requestLink("ana@mail.com");
    await reset(lastToken(), "nueva1234");
    const hash = jest.spyOn(PasswordService, "hash");
    const queries = countQueries();

    const response = await reset(lastToken(), "otra12345");

    expect(response.statusCode).toBe(410);
    expect(queries.count()).toBe(1);
    expect(hash).not.toHaveBeenCalled();
  });

  it("levanta el bloqueo de RN3 (escenario 8, CL17)", async () => {
    await Promise.all(Array.from({ length: 5 }, () => login("mala1234")));
    expect((await login("auto1234")).statusCode).toBe(429);
    await requestLink("ana@mail.com");

    await reset(lastToken(), "nueva1234");

    expect((await login("nueva1234")).statusCode).toBe(200);
  });

  it("responde 400 passwordTooShort y el enlace sigue sirviendo (escenario 9)", async () => {
    await requestLink("ana@mail.com");

    const response = await reset(lastToken(), "auto123");

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      code: "invalidFields",
      fields: { password: "passwordTooShort" },
    });
    expect((await check(lastToken())).statusCode).toBe(204);
  });

  it("acepta la misma contraseña de antes (RN2)", async () => {
    await requestLink("ana@mail.com");

    expect((await reset(lastToken(), "auto1234")).statusCode).toBe(204);
    expect((await login("auto1234")).statusCode).toBe(200);
  });
});

describe("la recuperación y el cambio de email (R6)", () => {
  const anaId = async (): Promise<string> =>
    (await runSql<{ id: string }>("SELECT id FROM accounts WHERE email = 'ana@mail.com'")).rows[0]!
      .id;

  const pendingEmails = async (): Promise<string[]> => {
    const result = await runSql<{ email: string }>("SELECT email FROM email_changes");
    return result.rows.map((row) => row.email);
  };

  const confirmChange = (token: string): Promise<LightMyRequestResponse> =>
    post("/api/email-changes/confirmations", { token });

  beforeEach(async () => {
    await seedAccount({ email: "ana@mail.com", passwordHash });
  });

  it("crear una contraseña con el enlace borra el cambio de email pendiente, en 2 sentencias (CL13)", async () => {
    const changeToken = await seedEmailChange(await anaId(), "ana.perez@mail.com");
    await requestLink("ana@mail.com");
    const queries = countQueries();

    const response = await reset(lastToken(), "nueva1234");

    expect(queries.count()).toBe(2);
    expect(response.statusCode).toBe(204);
    expect(await pendingEmails()).toEqual([]);
    expect((await confirmChange(changeToken)).statusCode).toBe(410);
  });

  it("pedir un enlace de recuperación no toca el cambio pendiente", async () => {
    await seedEmailChange(await anaId(), "ana.perez@mail.com");

    await requestLink("ana@mail.com");

    expect(await pendingEmails()).toEqual(["ana.perez@mail.com"]);
  });

  it("pedir un cambio de email no anula el enlace de recuperación", async () => {
    const accountId = await anaId();
    const cookie = sessionCookie(await seedSession(accountId));
    await requestLink("ana@mail.com");
    jest.spyOn(MailService, "sendEmailChangeEmail").mockResolvedValue(undefined);

    const change = await post(
      "/api/me/email-changes",
      { email: "ana.perez@mail.com", password: "auto1234" },
      cookie
    );

    expect(change.statusCode).toBe(202);
    expect((await check(lastToken())).statusCode).toBe(204);
  });
});
