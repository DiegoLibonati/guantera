import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { countQueries, resetDatabase } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import { seedAccount, seedSession, sessionCookie } from "@tests/__mocks__/session.mock";

let app: GuanteraApp;

beforeAll(async () => {
  app = buildApp();
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

beforeEach(resetDatabase);

describe("DELETE /api/sessions/current", () => {
  it("cierra solo la sesión de ese dispositivo y borra la cookie (CA12)", async () => {
    const accountId = await seedAccount({ email: "ana@mail.com" });
    const phone = sessionCookie(await seedSession(accountId));
    const computer = sessionCookie(await seedSession(accountId));
    const queries = countQueries();

    const response = await send(app, "DELETE", "/api/sessions/current", phone);

    expect(queries.count()).toBe(1);
    expect(response.statusCode).toBe(204);
    expect(String(response.headers["set-cookie"])).toMatch(/^guantera=;.*Expires=Thu, 01 Jan 1970/);
    const closed = await send(app, "GET", "/api/me", phone);
    expect(closed.statusCode).toBe(401);
    expect(closed.json()).toEqual({ code: "sessionClosed" });
    expect((await send(app, "GET", "/api/me", computer)).statusCode).toBe(200);
  });

  it("responde 204 sin cookie y sin consultar la base", async () => {
    const queries = countQueries();

    const response = await send(app, "DELETE", "/api/sessions/current");

    expect(response.statusCode).toBe(204);
    expect(queries.count()).toBe(0);
  });
});
