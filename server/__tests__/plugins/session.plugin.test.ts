import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { tokenHelper } from "@/helpers/token.helper";

import { buildTestApp } from "@tests/__mocks__/app.mock";
import { resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { seedAccountWithSession, sessionCookie } from "@tests/__mocks__/session.mock";

let app: GuanteraApp;

beforeAll(async () => {
  app = await buildTestApp();
});

afterAll(async () => {
  await app.close();
});

beforeEach(resetDatabase);

const getMe = (cookie?: string): Promise<LightMyRequestResponse> =>
  app.inject({ method: "GET", url: "/api/test/me", headers: cookie ? { cookie } : {} });

describe("session plugin", () => {
  it("sin cookie responde 401 noSession", async () => {
    const response = await getMe();

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ code: "noSession" });
  });

  it("con un token desconocido responde 401 sessionClosed", async () => {
    const response = await getMe(sessionCookie(tokenHelper.createToken().token));

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ code: "sessionClosed" });
  });

  it("con una sesión de hace 30 días y 1 minuto responde 401 sessionClosed", async () => {
    const { token, cookie } = await seedAccountWithSession("ana@mail.com");
    await runSql(
      "UPDATE sessions SET last_seen_at = now() - interval '30 days 1 minute' WHERE token_hash = $1",
      [tokenHelper.hashToken(token)]
    );

    const response = await getMe(cookie);

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ code: "sessionClosed" });
  });

  it("con una sesión vigente deja pasar con la cuenta", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");

    const response = await getMe(cookie);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ accountId });
  });

  it("revisa la sesión antes que el cuerpo", async () => {
    const response = await app.inject({
      method: "POST",
      url: "/api/test/me",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({ value: "no" }),
    });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ code: "noSession" });
  });

  it("setSessionCookie pone la cookie de desarrollo sin Secure", async () => {
    const response = await app.inject({ method: "POST", url: "/api/test/cookie" });

    expect(response.headers["set-cookie"]).toBe(
      "guantera=abc; Max-Age=34560000; Path=/; HttpOnly; SameSite=Lax"
    );
  });
});
