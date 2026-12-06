import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import MailService from "@/services/mail.service";
import PasswordService from "@/services/password.service";

import { emailKeyHelper } from "@/helpers/email_key.helper";

import Mailer from "@/configs/mailer.config";
import { env } from "@/configs/env.config";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import {
  seedAccount,
  seedEmailChange,
  seedResetLink,
  seedSession,
  sessionCookie,
} from "@tests/__mocks__/session.mock";

let app: GuanteraApp;
let passwordHash: string;
let sendSpy: jest.SpyInstance;

interface Seeded {
  accountId: string;
  cookie: string;
  other: string;
}

const seedAna = async (): Promise<Seeded> => {
  const accountId = await seedAccount({ email: "ana@mail.com", passwordHash });
  return {
    accountId,
    cookie: sessionCookie(await seedSession(accountId)),
    other: sessionCookie(await seedSession(accountId)),
  };
};

const changePassword = (
  cookie: string | undefined,
  password: string,
  newPassword: string
): Promise<LightMyRequestResponse> =>
  send(app, "PUT", "/api/me/password", cookie, { password, newPassword });

const login = (password: string): Promise<LightMyRequestResponse> =>
  send(app, "POST", "/api/sessions", undefined, { email: "ana@mail.com", password });

const emailKey = (email: string): Buffer => emailKeyHelper.compute(email, env.EMAIL_KEY_SECRET);

const guard = async (): Promise<number | null> => {
  const result = await runSql<{ failed_count: number }>(
    "SELECT failed_count FROM login_guards WHERE email_key = $1",
    [emailKey("ana@mail.com")]
  );
  return result.rows[0]?.failed_count ?? null;
};

const events = async (): Promise<string[]> => {
  const result = await runSql<{ event: string }>("SELECT event FROM activity_log ORDER BY id");
  return result.rows.map((row) => row.event);
};

const storedHash = async (accountId: string): Promise<string> => {
  const result = await runSql<{ password_hash: string }>(
    "SELECT password_hash FROM accounts WHERE id = $1",
    [accountId]
  );
  return result.rows[0]!.password_hash;
};

const changeTimes = async (count: number, cookie: string, password: string): Promise<number[]> => {
  const codes: number[] = [];
  await Array.from({ length: count }).reduce<Promise<void>>(async (previous) => {
    await previous;
    codes.push((await changePassword(cookie, password, "moto5678")).statusCode);
  }, Promise.resolve());
  return codes;
};

const loginTimes = async (count: number, password: string): Promise<void> => {
  await Array.from({ length: count }).reduce<Promise<void>>(async (previous) => {
    await previous;
    await login(password);
  }, Promise.resolve());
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
  sendSpy = jest.spyOn(Mailer, "send").mockResolvedValue(undefined);
});

describe("PUT /api/me/password", () => {
  describe("con la contraseña actual correcta (CA20, RN5)", () => {
    it("responde 204 sin cuerpo ni cookie, en S + 2 sentencias", async () => {
      const { cookie } = await seedAna();
      const queries = countQueries();

      const response = await changePassword(cookie, "auto1234", "moto5678");

      expect(queries.count()).toBe(3);
      expect(response.statusCode).toBe(204);
      expect(response.body).toBe("");
      expect(response.headers["set-cookie"]).toBeUndefined();
    });

    it("entra con la contraseña nueva y no con la anterior", async () => {
      const { cookie } = await seedAna();

      await changePassword(cookie, "auto1234", "moto5678");

      expect((await login("moto5678")).statusCode).toBe(200);
      expect((await login("auto1234")).statusCode).toBe(401);
    });

    it("deja abierta la sesión de este pedido y cierra las otras", async () => {
      const { cookie, other } = await seedAna();

      await changePassword(cookie, "auto1234", "moto5678");

      expect((await send(app, "GET", "/api/me", cookie)).statusCode).toBe(200);
      const closed = await send(app, "GET", "/api/me", other);
      expect(closed.statusCode).toBe(401);
      expect(closed.json()).toEqual({ code: "sessionClosed" });
    });

    it("anula el enlace de recuperación pedido antes (CA24)", async () => {
      const { accountId, cookie } = await seedAna();
      const token = await seedResetLink(accountId);

      await changePassword(cookie, "auto1234", "moto5678");

      const check = await send(app, "POST", "/api/password-resets/checks", undefined, { token });
      expect(check.statusCode).toBe(410);
    });

    it("borra el cambio de email pendiente (CL5)", async () => {
      const { accountId, cookie } = await seedAna();
      await seedEmailChange(accountId, "ana.perez@mail.com");

      await changePassword(cookie, "auto1234", "moto5678");

      const changes = await runSql("SELECT 1 FROM email_changes");
      expect(changes.rows).toEqual([]);
    });

    it("vuelve el contador de intentos a 0", async () => {
      const { cookie } = await seedAna();
      await changeTimes(2, cookie, "mala1234");
      expect(await guard()).toBe(2);

      await changePassword(cookie, "auto1234", "moto5678");

      expect(await guard()).toBeNull();
    });

    it("registra password_changed con el email y la IP, sin contraseñas ni hashes (FR-015)", async () => {
      const { cookie } = await seedAna();

      await changePassword(cookie, "auto1234", "moto5678");

      const log = await runSql<Record<string, unknown>>(
        "SELECT event, email, new_email, host(ip) AS ip FROM activity_log ORDER BY id"
      );
      expect(log.rows).toEqual([
        { event: "password_changed", email: "ana@mail.com", new_email: null, ip: "127.0.0.1" },
      ]);
      const everything = JSON.stringify((await runSql("SELECT * FROM activity_log")).rows);
      expect(everything).not.toMatch(/auto1234|moto5678|argon2/);
    });

    it("no manda ningún email", async () => {
      const { cookie } = await seedAna();
      const mailSpy = jest.spyOn(MailService, "sendEmailChangeEmail");

      await changePassword(cookie, "auto1234", "moto5678");

      expect(sendSpy).not.toHaveBeenCalled();
      expect(mailSpy).not.toHaveBeenCalled();
    });
  });

  describe("con campos inválidos responde 400 invalidFields, sin sumar un intento, en S sentencias", () => {
    const nfc = "café1234".normalize("NFC");
    const nfd = "café1234".normalize("NFD");
    const long = "a".repeat(65);

    it.each([
      ["", "moto5678", { password: "passwordRequired" }],
      ["auto1234", "", { newPassword: "passwordRequired" }],
      ["auto1234", "moto567", { newPassword: "passwordTooShort" }],
      ["auto1234", long, { newPassword: "passwordTooLong" }],
      ["auto1234", "auto1234", { newPassword: "passwordUnchanged" }],
      [nfc, nfd, { newPassword: "passwordUnchanged" }],
      ["moto567", "moto567", { newPassword: "passwordUnchanged" }],
      [long, long, { newPassword: "passwordUnchanged" }],
      ["", "", { password: "passwordRequired", newPassword: "passwordRequired" }],
      ["", "moto567", { password: "passwordRequired", newPassword: "passwordTooShort" }],
    ])("con %p y %p responde %p (CA21, CA22, CL18)", async (password, newPassword, fields) => {
      const { accountId, cookie } = await seedAna();
      const queries = countQueries();

      const response = await changePassword(cookie, password, newPassword);

      expect(queries.count()).toBe(1);
      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ code: "invalidFields", fields });
      expect(await guard()).toBeNull();
      expect(await storedHash(accountId)).toBe(passwordHash);
    });
  });

  describe("con la contraseña actual incorrecta (CL11, RN3 de v2)", () => {
    it("responde 403 wrongPassword, suma un intento y registra login_failed, en S + 2 sentencias", async () => {
      const { accountId, cookie } = await seedAna();
      const queries = countQueries();

      const response = await changePassword(cookie, "mala1234", "moto5678");

      expect(queries.count()).toBe(3);
      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({ code: "wrongPassword" });
      expect(await guard()).toBe(1);
      expect(await events()).toEqual(["login_failed"]);
      expect(await storedHash(accountId)).toBe(passwordHash);
    });

    it("el quinto registra login_locked y el sexto, con la correcta, responde 429 sin cambiar nada en S + 1", async () => {
      const { accountId, cookie, other } = await seedAna();

      expect(await changeTimes(5, cookie, "mala1234")).toEqual([403, 403, 403, 403, 403]);
      expect(await events()).toEqual([
        "login_failed",
        "login_failed",
        "login_failed",
        "login_failed",
        "login_locked",
      ]);
      const queries = countQueries();
      const sixth = await changePassword(cookie, "auto1234", "moto5678");

      expect(queries.count()).toBe(2);
      expect(sixth.statusCode).toBe(429);
      expect(sixth.json()).toEqual({ code: "tooManyAttempts" });
      expect(await storedHash(accountId)).toBe(passwordHash);
      expect((await send(app, "GET", "/api/me", other)).statusCode).toBe(200);
    });
  });

  describe("el contador lo comparten el inicio de sesión y las ventanas (CA23)", () => {
    it("3 fallos al iniciar sesión y 2 aquí bloquean la cuenta en los dos lados", async () => {
      const { cookie } = await seedAna();
      await loginTimes(3, "mala1234");

      expect(await changeTimes(2, cookie, "mala1234")).toEqual([403, 403]);

      expect((await changePassword(cookie, "auto1234", "moto5678")).statusCode).toBe(429);
      expect((await login("auto1234")).statusCode).toBe(429);
    });

    it("con la contraseña actual correcta el contador vuelve a 0 y el inicio de sesión no se bloquea", async () => {
      const { cookie } = await seedAna();
      await loginTimes(3, "mala1234");

      expect((await changePassword(cookie, "auto1234", "moto5678")).statusCode).toBe(204);
      await loginTimes(4, "mala1234");

      expect((await login("moto5678")).statusCode).toBe(200);
    });
  });

  describe("el resto de los errores", () => {
    it.each([
      [{ password: "auto1234", newPassword: "moto5678", extra: 1 }],
      [{ password: "auto1234", newPassword: 12345678 }],
      [{ password: "a".repeat(1025), newPassword: "moto5678" }],
      [{ password: "auto1234" }],
    ])("responde 400 invalidPayload con %p", async (payload) => {
      const { cookie } = await seedAna();

      const response = await send(app, "PUT", "/api/me/password", cookie, payload);

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ code: "invalidPayload" });
    });

    it("responde 415 unsupportedMediaType sin JSON", async () => {
      const { cookie } = await seedAna();

      const response = await app.inject({
        method: "PUT",
        url: "/api/me/password",
        headers: { cookie, "content-type": "text/plain" },
        payload: "auto1234",
      });

      expect(response.statusCode).toBe(415);
      expect(response.json()).toEqual({ code: "unsupportedMediaType" });
    });

    it("responde 403 forbiddenOrigin desde otro origen", async () => {
      const { accountId, cookie } = await seedAna();

      const response = await app.inject({
        method: "PUT",
        url: "/api/me/password",
        headers: { cookie, "content-type": "application/json", origin: "http://otro.test" },
        payload: JSON.stringify({ password: "auto1234", newPassword: "moto5678" }),
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({ code: "forbiddenOrigin" });
      expect(await storedHash(accountId)).toBe(passwordHash);
    });

    it("responde 401 noSession sin cookie y 401 sessionClosed con la sesión borrada", async () => {
      const { cookie } = await seedAna();
      const noCookie = await changePassword(undefined, "auto1234", "moto5678");
      await runSql("DELETE FROM sessions");

      const closed = await changePassword(cookie, "auto1234", "moto5678");

      expect(noCookie.statusCode).toBe(401);
      expect(noCookie.json()).toEqual({ code: "noSession" });
      expect(closed.statusCode).toBe(401);
      expect(closed.json()).toEqual({ code: "sessionClosed" });
    });
  });
});
