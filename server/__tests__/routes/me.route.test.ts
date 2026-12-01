import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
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

const insertServices = async (
  vehicleId: number,
  services: readonly (readonly [string, number])[]
): Promise<void> => {
  await runSql(
    "INSERT INTO services (vehicle_id, request_id, date, km, work_done) SELECT $1, gen_random_uuid(), t.date, t.km, 'Service' FROM unnest($2::date[], $3::int[]) WITH ORDINALITY AS t(date, km, position) ORDER BY t.position",
    [vehicleId, services.map(([date]) => date), services.map(([, km]) => km)]
  );
};

const lastRecordOf = async (cookie: string): Promise<unknown> => {
  const { vehicles } = (await getMe(cookie)).json();
  return vehicles[0].lastRecord;
};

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
        {
          id: first,
          plate: "AB 123 CD",
          recordCount: 5,
          lastRecord: { date: "2020-01-06", km: 5000 },
        },
        { id: second, plate: "A 123 BCD", recordCount: 0, lastRecord: null },
        {
          id: third,
          plate: "123 ABC",
          recordCount: 1,
          lastRecord: { date: "2020-01-02", km: 1000 },
        },
      ],
    });
  });

  it("no trae services ni campos de más (FR-016 de v2)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedServices(await seedVehicle(accountId, "AB 123 CD"), 2);

    const body = (await getMe(cookie)).json();

    expect(Object.keys(body).toSorted()).toEqual(["email", "vehicles"]);
    expect(Object.keys(body.vehicles[0]).toSorted()).toEqual([
      "id",
      "lastRecord",
      "plate",
      "recordCount",
    ]);
    expect(Object.keys(body.vehicles[0].lastRecord).toSorted()).toEqual(["date", "km"]);
  });

  it("un vehículo sin services trae lastRecord en null y recordCount 0 (RN12)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");

    const { vehicles } = (await getMe(cookie)).json();

    expect(vehicles).toEqual([
      { id: vehicleId, plate: "AB 123 CD", recordCount: 0, lastRecord: null },
    ]);
  });

  it("con un service, lastRecord trae su fecha en AAAA-MM-DD y sus km (CA21)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await insertServices(await seedVehicle(accountId, "AB 123 CD"), [["2026-03-15", 45000]]);

    expect(await lastRecordOf(cookie)).toEqual({ date: "2026-03-15", km: 45000 });
  });

  it("con dos services del mismo día gana el de más km (CL7)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await insertServices(await seedVehicle(accountId, "AB 123 CD"), [
      ["2026-03-15", 45200],
      ["2026-03-15", 45000],
    ]);

    expect(await lastRecordOf(cookie)).toEqual({ date: "2026-03-15", km: 45200 });
  });

  it("con el mismo día y los mismos km gana el de mayor id (RN12)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await insertServices(vehicleId, [
      ["2026-03-15", 45000],
      ["2026-03-15", 45000],
    ]);

    const latest = await runSql<{ date: string; km: number }>(
      "SELECT to_char(date, 'YYYY-MM-DD') AS date, km FROM services WHERE vehicle_id = $1 ORDER BY id DESC LIMIT 1",
      [vehicleId]
    );
    expect(await lastRecordOf(cookie)).toEqual(latest.rows[0]);
  });

  it("una fecha más reciente gana aunque tenga menos km (RN12)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await insertServices(await seedVehicle(accountId, "AB 123 CD"), [
      ["2026-01-10", 90000],
      ["2026-03-15", 45000],
    ]);

    expect(await lastRecordOf(cookie)).toEqual({ date: "2026-03-15", km: 45000 });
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
    expect(vehicles.map((item: { lastRecord: unknown }) => item.lastRecord)).toEqual(
      Array.from({ length: 20 }, () => ({ date: "2020-04-10", km: 100000 }))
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
      vehicles: [
        {
          id: anaVehicle,
          plate: "AB 123 CD",
          recordCount: 3,
          lastRecord: { date: "2020-01-04", km: 3000 },
        },
      ],
    });
    expect(juanBody).toEqual({
      email: "juan@mail.com",
      vehicles: [
        {
          id: juanVehicle,
          plate: "AB 123 CD",
          recordCount: 1,
          lastRecord: { date: "2020-01-02", km: 1000 },
        },
      ],
    });
  });
});
