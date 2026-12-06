import { createHash } from "node:crypto";

import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import MailService from "@/services/mail.service";
import PasswordService from "@/services/password.service";

import { emailKeyHelper } from "@/helpers/email_key.helper";
import { tokenHelper } from "@/helpers/token.helper";

import { env } from "@/configs/env.config";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import {
  seedAccount,
  seedResetLink,
  seedServices,
  seedSession,
  seedVehicle,
  sessionCookie,
} from "@tests/__mocks__/session.mock";

let app: GuanteraApp;
let passwordHash: string;
let sendSpy: jest.SpyInstance;

interface Seeded {
  accountId: string;
  cookie: string;
}

const seedAna = async (): Promise<Seeded> => {
  const accountId = await seedAccount({ email: "ana@mail.com", passwordHash });
  return { accountId, cookie: sessionCookie(await seedSession(accountId)) };
};

const requestChange = (
  cookie: string | undefined,
  email: string,
  password = "auto1234"
): Promise<LightMyRequestResponse> =>
  send(app, "POST", "/api/me/email-changes", cookie, { email, password });

const confirmChange = (token: string): Promise<LightMyRequestResponse> =>
  send(app, "POST", "/api/email-changes/confirmations", undefined, { token });

const login = (email: string, password = "auto1234"): Promise<LightMyRequestResponse> =>
  send(app, "POST", "/api/sessions", undefined, { email, password });

const lastToken = (): string => {
  const call = sendSpy.mock.calls.at(-1) as [string, string] | undefined;
  if (!call) throw new Error("no se mandó ningún email");
  return call[1];
};

const emailKey = (email: string): Buffer => emailKeyHelper.compute(email, env.EMAIL_KEY_SECRET);

const guard = async (): Promise<number | null> => {
  const result = await runSql<{ failed_count: number }>(
    "SELECT failed_count FROM login_guards WHERE email_key = $1",
    [emailKey("ana@mail.com")]
  );
  return result.rows[0]?.failed_count ?? null;
};

const pendingChanges = async (): Promise<{ email: string; token_hash: Buffer }[]> => {
  const result = await runSql<{ email: string; token_hash: Buffer }>(
    "SELECT email, token_hash FROM email_changes"
  );
  return result.rows;
};

const events = async (): Promise<string[]> => {
  const result = await runSql<{ event: string }>("SELECT event FROM activity_log ORDER BY id");
  return result.rows.map((row) => row.event);
};

const emailOf = async (accountId: string): Promise<string | null> => {
  const result = await runSql<{ email: string }>("SELECT email FROM accounts WHERE id = $1", [
    accountId,
  ]);
  return result.rows[0]?.email ?? null;
};

const hashOf = (token: string): Buffer => createHash("sha256").update(token).digest();

const requestTimes = async (count: number, cookie: string, password: string): Promise<number[]> => {
  const codes: number[] = [];
  await Array.from({ length: count }).reduce<Promise<void>>(async (previous) => {
    await previous;
    codes.push((await requestChange(cookie, "ana.perez@mail.com", password)).statusCode);
  }, Promise.resolve());
  return codes;
};

const seedSends = async (email: string, kind: string, ages: string[]): Promise<void> => {
  await runSql(
    "INSERT INTO email_sends (email_key, kind, sent_at) VALUES ($1, $2, ARRAY(SELECT now() - unnest($3::interval[])))",
    [emailKey(email), kind, ages]
  );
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
  sendSpy = jest.spyOn(MailService, "sendEmailChangeEmail").mockResolvedValue(undefined);
});

describe("POST /api/me/email-changes", () => {
  describe("pedir el cambio", () => {
    it("responde 202 con el email nuevo normalizado y lo manda solo a ese email (CA14, CL1)", async () => {
      const { cookie } = await seedAna();
      const queries = countQueries();

      const response = await requestChange(cookie, " Ana.Perez@Mail.com ");

      expect(queries.count()).toBe(3);
      expect(response.statusCode).toBe(202);
      expect(response.json()).toStrictEqual({ pendingEmail: "ana.perez@mail.com" });
      expect(sendSpy).toHaveBeenCalledTimes(1);
      expect(sendSpy).toHaveBeenCalledWith("ana.perez@mail.com", expect.any(String));
      expect(lastToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
    });

    it("guarda el pedido con el hash del enlace y 24 horas, y la cuenta sigue con su email", async () => {
      const { accountId, cookie } = await seedAna();

      await requestChange(cookie, " Ana.Perez@Mail.com ");

      const row = await runSql<{
        account_id: string;
        email: string;
        token_hash: Buffer;
        lasts_24_hours: boolean;
      }>(
        "SELECT account_id, email, token_hash, expires_at BETWEEN now() + interval '23 hours 59 minutes' AND now() + interval '24 hours' AS lasts_24_hours FROM email_changes"
      );
      expect(row.rows).toEqual([
        {
          account_id: accountId,
          email: "ana.perez@mail.com",
          token_hash: hashOf(lastToken()),
          lasts_24_hours: true,
        },
      ]);
      expect(await emailOf(accountId)).toBe("ana@mail.com");
      expect((await login("ana@mail.com")).statusCode).toBe(200);
    });

    it("registra email_change_requested con los dos emails y la IP (FR-015)", async () => {
      const { cookie } = await seedAna();

      await requestChange(cookie, "ana.perez@mail.com");

      const log = await runSql<Record<string, unknown>>(
        "SELECT event, email, new_email, host(ip) AS ip FROM activity_log ORDER BY id"
      );
      expect(log.rows).toEqual([
        {
          event: "email_change_requested",
          email: "ana@mail.com",
          new_email: "ana.perez@mail.com",
          ip: "127.0.0.1",
        },
      ]);
      const everything = JSON.stringify((await runSql("SELECT * FROM activity_log")).rows);
      expect(everything).not.toContain(lastToken());
      expect(everything).not.toContain("auto1234");
    });

    it("otro pedido a otro email reemplaza el anterior (CL2)", async () => {
      const { cookie } = await seedAna();
      await requestChange(cookie, "ana.perez@mail.com");

      expect((await requestChange(cookie, "ana.p@mail.com")).statusCode).toBe(202);

      expect(await pendingChanges()).toEqual([
        { email: "ana.p@mail.com", token_hash: hashOf(lastToken()) },
      ]);
    });

    it.each([
      ["", "auto1234", { email: "emailRequired" }],
      ["ana@", "auto1234", { email: "emailInvalid" }],
      [" ANA@mail.com ", "auto1234", { email: "emailUnchanged" }],
      ["ana.perez@mail.com", "", { password: "passwordRequired" }],
      ["", "", { email: "emailRequired", password: "passwordRequired" }],
      [" ANA@mail.com ", "", { email: "emailUnchanged", password: "passwordRequired" }],
    ])(
      "con %p y %p responde 400 invalidFields %p, sin sumar un intento ni mandar nada, en S sentencias",
      async (email, password, fields) => {
        const { cookie } = await seedAna();
        const queries = countQueries();

        const response = await requestChange(cookie, email, password);

        expect(queries.count()).toBe(1);
        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({ code: "invalidFields", fields });
        expect(await guard()).toBeNull();
        expect(sendSpy).not.toHaveBeenCalled();
      }
    );

    it("con la cuenta bloqueada responde 429 tooManyAttempts aunque la contraseña sea correcta, en S + 1 (CL11)", async () => {
      const { cookie } = await seedAna();
      await runSql(
        "INSERT INTO login_guards (email_key, failed_count, locked_until) VALUES ($1, 5, now() + interval '15 minutes')",
        [emailKey("ana@mail.com")]
      );
      const queries = countQueries();

      const response = await requestChange(cookie, "ana.perez@mail.com");

      expect(queries.count()).toBe(2);
      expect(response.statusCode).toBe(429);
      expect(response.json()).toEqual({ code: "tooManyAttempts" });
      expect(sendSpy).not.toHaveBeenCalled();
      expect(await pendingChanges()).toEqual([]);
    });

    it("con la contraseña incorrecta responde 403 wrongPassword, suma un intento y no manda nada, en S + 2 (CA17)", async () => {
      const { cookie } = await seedAna();
      const queries = countQueries();

      const response = await requestChange(cookie, "ana.perez@mail.com", "mala1234");

      expect(queries.count()).toBe(3);
      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({ code: "wrongPassword" });
      expect(await guard()).toBe(1);
      expect(await events()).toEqual(["login_failed"]);
      expect(sendSpy).not.toHaveBeenCalled();
      expect(await pendingChanges()).toEqual([]);
    });

    it("el quinto intento incorrecto registra login_locked", async () => {
      const { cookie } = await seedAna();

      expect(await requestTimes(5, cookie, "mala1234")).toEqual([403, 403, 403, 403, 403]);

      expect((await events()).at(-1)).toBe("login_locked");
      expect((await requestChange(cookie, "ana.perez@mail.com")).statusCode).toBe(429);
    });

    it("con la contraseña incorrecta y el email de otra cuenta responde 403, nunca 409 (RN4)", async () => {
      const { cookie } = await seedAna();
      await seedAccount({ email: "beto@mail.com" });

      const response = await requestChange(cookie, "beto@mail.com", "mala1234");

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({ code: "wrongPassword" });
    });

    it("con el email de una cuenta confirmada responde 409 emailTaken, no manda nada y el pedido anterior sigue, en S + 2 (CA16)", async () => {
      const { cookie } = await seedAna();
      await seedAccount({ email: "beto@mail.com" });
      await requestChange(cookie, "ana.perez@mail.com");
      const previous = await pendingChanges();
      sendSpy.mockClear();
      const queries = countQueries();

      const response = await requestChange(cookie, "beto@mail.com");

      expect(queries.count()).toBe(3);
      expect(response.statusCode).toBe(409);
      expect(response.json()).toEqual({ code: "emailTaken" });
      expect(sendSpy).not.toHaveBeenCalled();
      expect(await pendingChanges()).toEqual(previous);
    });

    it("con el email de una cuenta sin confirmar responde 202 (CL12)", async () => {
      const { cookie } = await seedAna();
      await seedAccount({ email: "sinconfirmar@mail.com", confirmed: false });

      const response = await requestChange(cookie, "sinconfirmar@mail.com");

      expect(response.statusCode).toBe(202);
      expect(sendSpy).toHaveBeenCalledWith("sinconfirmar@mail.com", expect.any(String));
    });

    it("un segundo pedido al mismo email antes del minuto responde 429 emailRateLimited y deja el pedido anterior, en S + 2 (CL17)", async () => {
      const { cookie } = await seedAna();
      await requestChange(cookie, "ana.perez@mail.com");
      const previous = await pendingChanges();
      sendSpy.mockClear();
      const queries = countQueries();

      const response = await requestChange(cookie, "ana.perez@mail.com");

      expect(queries.count()).toBe(3);
      expect(response.statusCode).toBe(429);
      expect(response.json()).toEqual({ code: "emailRateLimited" });
      expect(sendSpy).not.toHaveBeenCalled();
      expect(await pendingChanges()).toEqual(previous);
    });

    it("con 5 envíos de cambio en la última hora responde 429 emailRateLimited", async () => {
      const { cookie } = await seedAna();
      await seedSends("ana.perez@mail.com", "email_change", [
        "50 minutes",
        "40 minutes",
        "30 minutes",
        "20 minutes",
        "10 minutes",
      ]);

      const response = await requestChange(cookie, "ana.perez@mail.com");

      expect(response.statusCode).toBe(429);
      expect(response.json()).toEqual({ code: "emailRateLimited" });
    });

    it("los envíos de confirmación y de recuperación a ese email no cuentan para el límite", async () => {
      const { cookie } = await seedAna();
      await seedSends("ana.perez@mail.com", "confirm", ["10 seconds"]);
      await seedSends("ana.perez@mail.com", "reset", ["10 seconds"]);

      expect((await requestChange(cookie, "ana.perez@mail.com")).statusCode).toBe(202);
    });

    describe("con el SMTP caído (CL30)", () => {
      it("responde 503 emailUnavailable sin dejar ningún pedido, en S + 3", async () => {
        const { cookie } = await seedAna();
        sendSpy.mockRejectedValueOnce(new Error("smtp"));
        const queries = countQueries();

        const response = await requestChange(cookie, "ana.perez@mail.com");

        expect(queries.count()).toBe(4);
        expect(response.statusCode).toBe(503);
        expect(response.json()).toEqual({ code: "emailUnavailable" });
        expect(await pendingChanges()).toEqual([]);
      });

      it("también borra el pedido anterior", async () => {
        const { cookie } = await seedAna();
        await requestChange(cookie, "ana.p@mail.com");
        sendSpy.mockRejectedValueOnce(new Error("smtp"));

        await requestChange(cookie, "ana.perez@mail.com");

        expect(await pendingChanges()).toEqual([]);
      });

      it("devuelve la reserva: pedirlo otra vez enseguida responde 202", async () => {
        const { cookie } = await seedAna();
        sendSpy.mockRejectedValueOnce(new Error("smtp"));
        await requestChange(cookie, "ana.perez@mail.com");

        const again = await requestChange(cookie, "ana.perez@mail.com");

        expect(again.statusCode).toBe(202);
        expect(await pendingChanges()).toEqual([
          { email: "ana.perez@mail.com", token_hash: hashOf(lastToken()) },
        ]);
      });

      it("registra email_failed con el email nuevo", async () => {
        const { cookie } = await seedAna();
        sendSpy.mockRejectedValueOnce(new Error("smtp"));

        await requestChange(cookie, "ana.perez@mail.com");

        const log = await runSql<Record<string, unknown>>(
          "SELECT event, email, new_email FROM activity_log ORDER BY id"
        );
        expect(log.rows).toEqual([
          {
            event: "email_change_requested",
            email: "ana@mail.com",
            new_email: "ana.perez@mail.com",
          },
          { event: "email_failed", email: "ana.perez@mail.com", new_email: null },
        ]);
      });
    });

    describe("con la contraseña correcta el contador vuelve a 0 (RN4)", () => {
      const seedFailures = async (): Promise<Seeded> => {
        const seeded = await seedAna();
        await requestTimes(2, seeded.cookie, "mala1234");
        expect(await guard()).toBe(2);
        return seeded;
      };

      it("con 202", async () => {
        const { cookie } = await seedFailures();
        expect((await requestChange(cookie, "ana.perez@mail.com")).statusCode).toBe(202);
        expect(await guard()).toBeNull();
      });

      it("con 409", async () => {
        const { cookie } = await seedFailures();
        await seedAccount({ email: "beto@mail.com" });
        expect((await requestChange(cookie, "beto@mail.com")).statusCode).toBe(409);
        expect(await guard()).toBeNull();
      });

      it("con 429 emailRateLimited", async () => {
        const { cookie } = await seedFailures();
        await seedSends("ana.perez@mail.com", "email_change", ["10 seconds"]);
        expect((await requestChange(cookie, "ana.perez@mail.com")).statusCode).toBe(429);
        expect(await guard()).toBeNull();
      });

      it("con 503", async () => {
        const { cookie } = await seedFailures();
        sendSpy.mockRejectedValueOnce(new Error("smtp"));
        expect((await requestChange(cookie, "ana.perez@mail.com")).statusCode).toBe(503);
        expect(await guard()).toBeNull();
      });
    });

    describe("el resto de los errores", () => {
      it.each([
        [{ email: "ana.perez@mail.com", password: "auto1234", extra: 1 }],
        [{ email: 12, password: "auto1234" }],
        [{ email: "a".repeat(1025), password: "auto1234" }],
        [{ email: "ana.perez@mail.com" }],
      ])("responde 400 invalidPayload con %p", async (payload) => {
        const { cookie } = await seedAna();

        const response = await send(app, "POST", "/api/me/email-changes", cookie, payload);

        expect(response.statusCode).toBe(400);
        expect(response.json()).toEqual({ code: "invalidPayload" });
      });

      it("responde 415 unsupportedMediaType sin JSON", async () => {
        const { cookie } = await seedAna();

        const response = await app.inject({
          method: "POST",
          url: "/api/me/email-changes",
          headers: { cookie, "content-type": "text/plain" },
          payload: "ana.perez@mail.com",
        });

        expect(response.statusCode).toBe(415);
        expect(response.json()).toEqual({ code: "unsupportedMediaType" });
      });

      it("responde 403 forbiddenOrigin desde otro origen", async () => {
        const { cookie } = await seedAna();

        const response = await app.inject({
          method: "POST",
          url: "/api/me/email-changes",
          headers: { cookie, "content-type": "application/json", origin: "http://otro.test" },
          payload: JSON.stringify({ email: "ana.perez@mail.com", password: "auto1234" }),
        });

        expect(response.statusCode).toBe(403);
        expect(response.json()).toEqual({ code: "forbiddenOrigin" });
        expect(sendSpy).not.toHaveBeenCalled();
      });

      it("responde 401 noSession sin cookie y 401 sessionClosed con la sesión borrada", async () => {
        const { cookie } = await seedAna();
        const noCookie = await requestChange(undefined, "ana.perez@mail.com");
        await runSql("DELETE FROM sessions");

        const closed = await requestChange(cookie, "ana.perez@mail.com");

        expect(noCookie.statusCode).toBe(401);
        expect(noCookie.json()).toEqual({ code: "noSession" });
        expect(closed.statusCode).toBe(401);
        expect(closed.json()).toEqual({ code: "sessionClosed" });
      });
    });
  });

  describe("abrir el enlace", () => {
    const requestAndGetToken = async (
      cookie: string,
      email = "ana.perez@mail.com"
    ): Promise<string> => {
      expect((await requestChange(cookie, email)).statusCode).toBe(202);
      return lastToken();
    };

    it("responde 200 con el email nuevo, sin cookie, en 1 sentencia (CL3, CA15)", async () => {
      const { cookie } = await seedAna();
      const token = await requestAndGetToken(cookie);
      const queries = countQueries();

      const response = await confirmChange(token);

      expect(queries.count()).toBe(1);
      expect(response.statusCode).toBe(200);
      expect(response.json()).toStrictEqual({ email: "ana.perez@mail.com" });
      expect(response.headers["set-cookie"]).toBeUndefined();
    });

    it("la cuenta entra con el email nuevo y no con el anterior, con los mismos vehículos y services", async () => {
      const { accountId, cookie } = await seedAna();
      const vehicleId = await seedVehicle(accountId, "AB 123 CD");
      await seedServices(vehicleId, 3);
      const token = await requestAndGetToken(cookie);

      await confirmChange(token);

      expect(await emailOf(accountId)).toBe("ana.perez@mail.com");
      expect((await login("ana.perez@mail.com")).statusCode).toBe(200);
      const old = await login("ana@mail.com");
      expect(old.statusCode).toBe(401);
      expect(old.json()).toEqual({ code: "invalidCredentials" });
      const vehicles = await runSql("SELECT id FROM vehicles WHERE account_id = $1", [accountId]);
      expect(vehicles.rows).toEqual([{ id: vehicleId }]);
      const services = await runSql<{ count: number }>(
        "SELECT count(*)::int AS count FROM services WHERE vehicle_id = $1",
        [vehicleId]
      );
      expect(services.rows).toEqual([{ count: 3 }]);
    });

    it("la sesión sigue abierta y GET /api/me trae el email nuevo (RN7)", async () => {
      const { cookie } = await seedAna();
      const token = await requestAndGetToken(cookie);

      await confirmChange(token);

      const me = await send(app, "GET", "/api/me", cookie);
      expect(me.statusCode).toBe(200);
      expect(me.json()).toMatchObject({ email: "ana.perez@mail.com" });
    });

    it("borra el pedido y registra email_changed con los dos emails y la IP", async () => {
      const { cookie } = await seedAna();
      const token = await requestAndGetToken(cookie);

      await confirmChange(token);

      expect(await pendingChanges()).toEqual([]);
      const log = await runSql<Record<string, unknown>>(
        "SELECT event, email, new_email, host(ip) AS ip FROM activity_log WHERE event = 'email_changed'"
      );
      expect(log.rows).toEqual([
        {
          event: "email_changed",
          email: "ana@mail.com",
          new_email: "ana.perez@mail.com",
          ip: "127.0.0.1",
        },
      ]);
    });

    it("deja libre el email anterior para otra cuenta (SC-005)", async () => {
      const { cookie } = await seedAna();
      const token = await requestAndGetToken(cookie);
      jest.spyOn(MailService, "sendConfirmationEmail").mockResolvedValue(undefined);

      await confirmChange(token);

      const created = await send(app, "POST", "/api/accounts", undefined, {
        email: "ana@mail.com",
        password: "otra1234",
      });
      expect(created.statusCode).toBe(201);
    });

    describe("responde 410 linkExpired (RN6)", () => {
      it("con el mismo enlace por segunda vez (CL16)", async () => {
        const { cookie } = await seedAna();
        const token = await requestAndGetToken(cookie);
        await confirmChange(token);

        const again = await confirmChange(token);

        expect(again.statusCode).toBe(410);
        expect(again.json()).toEqual({ code: "linkExpired" });
      });

      it("vencido", async () => {
        const { accountId, cookie } = await seedAna();
        const token = await requestAndGetToken(cookie);
        await runSql("UPDATE email_changes SET expires_at = now() - interval '1 minute'");

        expect((await confirmChange(token)).statusCode).toBe(410);
        expect(await emailOf(accountId)).toBe("ana@mail.com");
      });

      it("con el primero de dos pedidos (CL2, CA18)", async () => {
        const { cookie } = await seedAna();
        const first = await requestAndGetToken(cookie, "ana.perez@mail.com");
        await requestAndGetToken(cookie, "ana.p@mail.com");

        expect((await confirmChange(first)).statusCode).toBe(410);
      });

      it("después de cambiar la contraseña (CL5)", async () => {
        const { cookie } = await seedAna();
        const token = await requestAndGetToken(cookie);
        await send(app, "PUT", "/api/me/password", cookie, {
          password: "auto1234",
          newPassword: "moto5678",
        });

        expect((await confirmChange(token)).statusCode).toBe(410);
      });

      it("después de crear una contraseña con la recuperación (CL13)", async () => {
        const { accountId, cookie } = await seedAna();
        const token = await requestAndGetToken(cookie);
        const resetToken = await seedResetLink(accountId);
        const reset = await send(app, "POST", "/api/password-resets", undefined, {
          token: resetToken,
          password: "moto5678",
        });
        expect(reset.statusCode).toBe(204);

        expect((await confirmChange(token)).statusCode).toBe(410);
      });

      it("de una cuenta eliminada (CL6)", async () => {
        const { cookie } = await seedAna();
        const token = await requestAndGetToken(cookie);
        await send(app, "POST", "/api/me/deletion", cookie, { password: "auto1234" });

        expect((await confirmChange(token)).statusCode).toBe(410);
      });

      it("con un token que no existe", async () => {
        const response = await confirmChange(tokenHelper.createToken().token);

        expect(response.statusCode).toBe(410);
        expect(response.json()).toEqual({ code: "linkExpired" });
      });
    });

    it("responde 400 invalidPayload con un token que no tiene la forma de Guantera", async () => {
      const response = await confirmChange("corto");

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ code: "invalidPayload" });
    });

    it("si el email pasó a ser de una cuenta confirmada, responde 409 y anula el pedido (RN6)", async () => {
      const { accountId, cookie } = await seedAna();
      const token = await requestAndGetToken(cookie);
      await seedAccount({ email: "ana.perez@mail.com" });

      const response = await confirmChange(token);

      expect(response.statusCode).toBe(409);
      expect(response.json()).toEqual({ code: "emailTaken" });
      expect(await emailOf(accountId)).toBe("ana@mail.com");
      expect(await pendingChanges()).toEqual([]);
      expect(await events()).not.toContain("email_changed");
    });

    it("borra la cuenta sin confirmar que tenía el email, y su enlace deja de servir (CL12)", async () => {
      const { accountId, cookie } = await seedAna();
      const confirmSpy = jest
        .spyOn(MailService, "sendConfirmationEmail")
        .mockResolvedValue(undefined);
      await send(app, "POST", "/api/accounts", undefined, {
        email: "ana.perez@mail.com",
        password: "otra1234",
      });
      const confirmToken = (confirmSpy.mock.calls[0] as [string, string])[1];
      const token = await requestAndGetToken(cookie);

      expect((await confirmChange(token)).statusCode).toBe(200);

      expect(await emailOf(accountId)).toBe("ana.perez@mail.com");
      const accounts = await runSql<{ count: number }>(
        "SELECT count(*)::int AS count FROM accounts"
      );
      expect(accounts.rows).toEqual([{ count: 1 }]);
      const confirm = await send(app, "POST", "/api/accounts/confirmations", undefined, {
        token: confirmToken,
      });
      expect(confirm.statusCode).toBe(410);
    });

    it("anula el enlace de recuperación del email anterior (CL14)", async () => {
      const { accountId, cookie } = await seedAna();
      const token = await requestAndGetToken(cookie);
      const resetToken = await seedResetLink(accountId);

      await confirmChange(token);

      const check = await send(app, "POST", "/api/password-resets/checks", undefined, {
        token: resetToken,
      });
      expect(check.statusCode).toBe(410);
    });
  });
});
