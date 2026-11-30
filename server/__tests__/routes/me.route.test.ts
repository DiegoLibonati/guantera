import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { countQueries, resetDatabase } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import {
  seedAccountWithSession,
  seedServices,
  seedServicesInAccount,
  seedVehicle,
  seedVehicles,
} from "@tests/__mocks__/session.mock";

let app: GuanteraApp;

beforeAll(async () => {
  app = buildApp();
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

beforeEach(resetDatabase);

const getMe = (cookie?: string): Promise<LightMyRequestResponse> =>
  app.inject({ method: "GET", url: "/api/me", headers: cookie ? { cookie } : {} });

describe("GET /api/me", () => {
  it("sin cookie responde 401 noSession", async () => {
    const response = await getMe();

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ code: "noSession" });
  });

  it("una cuenta sin vehículos devuelve la lista vacía (CL7)", async () => {
    const { cookie } = await seedAccountWithSession("ana@mail.com");

    const response = await getMe(cookie);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ email: "ana@mail.com", vehicles: [] });
  });

  it("devuelve los vehículos en el orden en que se agregaron, con su cantidad de services (CA4, RN3)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const first = await seedVehicle(accountId, "AB 123 CD");
    const second = await seedVehicle(accountId, "A 123 BCD");
    const third = await seedVehicle(accountId, "123 ABC");
    await seedServices(first, 5);
    await seedServices(third, 1);

    const response = await getMe(cookie);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      email: "ana@mail.com",
      vehicles: [
        { id: first, plate: "AB 123 CD", recordCount: 5 },
        { id: second, plate: "A 123 BCD", recordCount: 0 },
        { id: third, plate: "123 ABC", recordCount: 1 },
      ],
    });
  });

  it("no trae services ni campos de más (FR-016 de v2)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedServices(await seedVehicle(accountId, "AB 123 CD"), 2);

    const body = (await getMe(cookie)).json();

    expect(Object.keys(body).toSorted()).toEqual(["email", "vehicles"]);
    expect(Object.keys(body.vehicles[0]).toSorted()).toEqual(["id", "plate", "recordCount"]);
  });

  it("después de corregir la patente, el vehículo sigue primero con el mismo id (FR-007)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const first = await seedVehicle(accountId, "AB 123 CD");
    await seedVehicle(accountId, "A 123 BCD");

    await send(app, "PATCH", `/api/vehicles/${first}`, cookie, { plate: "AC 456 DE" });

    const { vehicles } = (await getMe(cookie)).json();
    expect(vehicles.map((item: { id: number; plate: string }) => [item.id, item.plate])).toEqual([
      [first, "AC 456 DE"],
      [expect.any(Number), "A 123 BCD"],
    ]);
  });

  it.each([0, 1])("hace 2 sentencias con %i vehículos", async (count) => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedVehicles(accountId, count);
    const queries = countQueries();

    const response = await getMe(cookie);

    expect(response.json().vehicles).toHaveLength(count);
    expect(queries.count()).toBe(2);
  });

  it("hace 2 sentencias con 20 vehículos de 100 services (RN4)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedVehicles(accountId, 20);
    await seedServicesInAccount(accountId, 100);
    const queries = countQueries();

    const { vehicles } = (await getMe(cookie)).json();

    expect(queries.count()).toBe(2);
    expect(vehicles).toHaveLength(20);
    expect(vehicles.map((item: { recordCount: number }) => item.recordCount)).toEqual(
      Array.from({ length: 20 }, () => 100)
    );
  });

  it("renueva la cookie con el mismo token y Max-Age de 400 días", async () => {
    const { token, cookie } = await seedAccountWithSession("ana@mail.com");

    const response = await getMe(cookie);

    expect(response.headers["set-cookie"]).toBe(
      `guantera=${token}; Max-Age=34560000; Path=/; HttpOnly; SameSite=Lax`
    );
  });

  it("cada cuenta ve solo su lista y sus cantidades, aunque tengan la misma patente (RN6 de v2)", async () => {
    const ana = await seedAccountWithSession("ana@mail.com");
    const juan = await seedAccountWithSession("juan@mail.com");
    const anaVehicle = await seedVehicle(ana.accountId, "AB 123 CD");
    const juanVehicle = await seedVehicle(juan.accountId, "AB 123 CD");
    await seedServices(anaVehicle, 3);
    await seedServices(juanVehicle, 1);

    const anaBody = (await getMe(ana.cookie)).json();
    const juanBody = (await getMe(juan.cookie)).json();

    expect(anaBody).toEqual({
      email: "ana@mail.com",
      vehicles: [{ id: anaVehicle, plate: "AB 123 CD", recordCount: 3 }],
    });
    expect(juanBody).toEqual({
      email: "juan@mail.com",
      vehicles: [{ id: juanVehicle, plate: "AB 123 CD", recordCount: 1 }],
    });
  });
});
