import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import {
  seedAccountWithSession,
  seedEmailChange,
  seedServicesInAccount,
  seedVehicles,
  sessionCookie,
} from "@tests/__mocks__/session.mock";

let app: GuanteraApp;

const getProfile = (cookie?: string, query = ""): Promise<LightMyRequestResponse> =>
  send(app, "GET", `/api/me/profile${query}`, cookie);

beforeAll(async () => {
  app = buildApp();
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

beforeEach(resetDatabase);

describe("GET /api/me/profile", () => {
  it("sin cambio pendiente responde 200 con el email y pendingEmail null (FR-004)", async () => {
    const { cookie } = await seedAccountWithSession("ana@mail.com");

    const response = await getProfile(cookie);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toStrictEqual({ email: "ana@mail.com", pendingEmail: null });
  });

  it("renueva la cookie como GET /api/me y no se guarda en caché", async () => {
    const { cookie, token } = await seedAccountWithSession("ana@mail.com");

    const response = await getProfile(cookie);

    expect(response.headers["set-cookie"]).toBe(
      `guantera=${token}; Max-Age=34560000; Path=/; HttpOnly; SameSite=Lax`
    );
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it("con un cambio pendiente trae el email pedido (RN4)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedEmailChange(accountId, "ana.perez@mail.com", "1 day");

    const response = await getProfile(cookie);

    expect(response.json()).toStrictEqual({
      email: "ana@mail.com",
      pendingEmail: "ana.perez@mail.com",
    });
  });

  it("con el cambio vencido, pendingEmail es null aunque la limpieza no haya pasado (CL4, CL23)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedEmailChange(accountId, "ana.perez@mail.com", "-1 minute");

    const response = await getProfile(cookie);

    expect(response.json()).toStrictEqual({ email: "ana@mail.com", pendingEmail: null });
  });

  it("trae el email actual de la cuenta, cambiado desde otro dispositivo (RN7)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await runSql("UPDATE accounts SET email = 'ana.perez@mail.com' WHERE id = $1", [accountId]);

    const response = await getProfile(cookie);

    expect(response.json()).toStrictEqual({ email: "ana.perez@mail.com", pendingEmail: null });
  });

  it("no trae el cambio pendiente de otra cuenta", async () => {
    const { cookie } = await seedAccountWithSession("ana@mail.com");
    const beto = await seedAccountWithSession("beto@mail.com");
    await seedEmailChange(beto.accountId, "beto.nuevo@mail.com");

    const response = await getProfile(cookie);

    expect(response.json()).toStrictEqual({ email: "ana@mail.com", pendingEmail: null });
  });

  it("responde 400 invalidPayload con cualquier parámetro de consulta", async () => {
    const { cookie } = await seedAccountWithSession("ana@mail.com");

    const response = await getProfile(cookie, "?pagina=1");

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: "invalidPayload" });
  });

  it("responde 401 noSession sin cookie y 401 sessionClosed con la sesión borrada", async () => {
    const { token } = await seedAccountWithSession("ana@mail.com");
    await runSql("DELETE FROM sessions");

    const noCookie = await getProfile();
    const closed = await getProfile(sessionCookie(token));

    expect(noCookie.statusCode).toBe(401);
    expect(noCookie.json()).toEqual({ code: "noSession" });
    expect(closed.statusCode).toBe(401);
    expect(closed.json()).toEqual({ code: "sessionClosed" });
  });

  it.each([0, 20])(
    "hace S + 1 sentencias con %i vehículos de 100 services (RN8)",
    async (vehicles) => {
      const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
      if (vehicles > 0) {
        await seedVehicles(accountId, vehicles);
        await seedServicesInAccount(accountId, 100);
      }
      await seedEmailChange(accountId, "ana.perez@mail.com");
      const queries = countQueries();

      const response = await getProfile(cookie);

      expect(response.statusCode).toBe(200);
      expect(queries.count()).toBe(2);
    }
  );
});
