import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import {
  seedAccountWithSession,
  seedMileage,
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

const getMe = (cookie?: string, query = ""): Promise<LightMyRequestResponse> =>
  app.inject({ method: "GET", url: `/api/me${query}`, headers: cookie ? { cookie } : {} });

interface Summary {
  id: number;
  plate: string;
}

const idsOf = (body: { vehicles: Summary[] }): number[] => body.vehicles.map((item) => item.id);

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
    expect(response.json()).toEqual({
      email: "ana@mail.com",
      vehicleCount: 0,
      page: 1,
      pageCount: 1,
      vehicles: [],
    });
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
      vehicleCount: 3,
      page: 1,
      pageCount: 1,
      vehicles: [
        {
          id: first,
          plate: "AB 123 CD",
          recordCount: 5,
          lastRecord: { date: "2020-01-06", km: 5000 },
          currentMileage: null,
        },
        {
          id: second,
          plate: "A 123 BCD",
          recordCount: 0,
          lastRecord: null,
          currentMileage: null,
        },
        {
          id: third,
          plate: "123 ABC",
          recordCount: 1,
          lastRecord: { date: "2020-01-02", km: 1000 },
          currentMileage: null,
        },
      ],
    });
  });

  it("no trae services ni campos de más (FR-016 de v2)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedServices(vehicleId, 2);
    await seedMileage(vehicleId, 52300, "2026-12-08");

    const body = (await getMe(cookie)).json();

    expect(Object.keys(body).toSorted()).toEqual([
      "email",
      "page",
      "pageCount",
      "vehicleCount",
      "vehicles",
    ]);
    expect(Object.keys(body.vehicles[0]).toSorted()).toEqual([
      "currentMileage",
      "id",
      "lastRecord",
      "plate",
      "recordCount",
    ]);
    expect(Object.keys(body.vehicles[0].lastRecord).toSorted()).toEqual(["date", "km"]);
    expect(Object.keys(body.vehicles[0].currentMileage).toSorted()).toEqual(["date", "km"]);
  });

  it("trae currentMileage en null sin kilometraje y con el valor guardado (RN5 de v9)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const withMileage = await seedVehicle(accountId, "AB 123 CD");
    const withoutMileage = await seedVehicle(accountId, "A 123 BCD");
    await seedMileage(withMileage, 52300, "2026-12-08");

    const { vehicles } = (await getMe(cookie)).json();

    expect(vehicles).toEqual([
      {
        id: withMileage,
        plate: "AB 123 CD",
        recordCount: 0,
        lastRecord: null,
        currentMileage: { km: 52300, date: "2026-12-08" },
      },
      {
        id: withoutMileage,
        plate: "A 123 BCD",
        recordCount: 0,
        lastRecord: null,
        currentMileage: null,
      },
    ]);
  });

  it("lastRecord no depende de currentMileage (RN1 de v9)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await insertServices(vehicleId, [["2026-11-20", 55000]]);
    await seedMileage(vehicleId, 40000, "2026-12-01");

    const { vehicles } = (await getMe(cookie)).json();

    expect(vehicles[0]).toMatchObject({
      lastRecord: { date: "2026-11-20", km: 55000 },
      currentMileage: { km: 40000, date: "2026-12-01" },
    });
  });

  it("un vehículo sin services trae lastRecord en null y recordCount 0 (RN12)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");

    const { vehicles } = (await getMe(cookie)).json();

    expect(vehicles).toEqual([
      { id: vehicleId, plate: "AB 123 CD", recordCount: 0, lastRecord: null, currentMileage: null },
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

  it("hace 2 sentencias con 20 vehículos de 100 services, con kilometraje (RN4, CA18 de v9)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedVehicles(accountId, 20);
    await seedServicesInAccount(accountId, 100);
    await runSql(
      "UPDATE vehicles SET current_km = 100000, current_km_date = '2020-04-10' WHERE account_id = $1",
      [accountId]
    );
    const queries = countQueries();

    const { vehicles } = (await getMe(cookie)).json();

    expect(queries.count()).toBe(2);
    expect(vehicles).toHaveLength(12);
    expect(vehicles.map((item: { recordCount: number }) => item.recordCount)).toEqual(
      Array.from({ length: 12 }, () => 100)
    );
    expect(vehicles.map((item: { lastRecord: unknown }) => item.lastRecord)).toEqual(
      Array.from({ length: 12 }, () => ({ date: "2020-04-10", km: 100000 }))
    );
    expect(vehicles.map((item: { currentMileage: unknown }) => item.currentMileage)).toEqual(
      Array.from({ length: 12 }, () => ({ km: 100000, date: "2020-04-10" }))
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
    await seedMileage(anaVehicle, 52300, "2026-12-08");
    await seedMileage(juanVehicle, 81000, "2026-11-30");

    const anaBody = (await getMe(ana.cookie)).json();
    const juanBody = (await getMe(juan.cookie)).json();

    expect(anaBody).toEqual({
      email: "ana@mail.com",
      vehicleCount: 1,
      page: 1,
      pageCount: 1,
      vehicles: [
        {
          id: anaVehicle,
          plate: "AB 123 CD",
          recordCount: 3,
          lastRecord: { date: "2020-01-04", km: 3000 },
          currentMileage: { km: 52300, date: "2026-12-08" },
        },
      ],
    });
    expect(juanBody).toEqual({
      email: "juan@mail.com",
      vehicleCount: 1,
      page: 1,
      pageCount: 1,
      vehicles: [
        {
          id: juanVehicle,
          plate: "AB 123 CD",
          recordCount: 1,
          lastRecord: { date: "2020-01-02", km: 1000 },
          currentMileage: { km: 81000, date: "2026-11-30" },
        },
      ],
    });
  });
});

describe("GET /api/me?page=N (v5)", () => {
  it("sin page trae los 12 primeros que se agregaron, con el total y las páginas (CA1)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const ids = await seedVehicles(accountId, 20);

    const response = await getMe(cookie);

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body).toMatchObject({ vehicleCount: 20, page: 1, pageCount: 2 });
    expect(idsOf(body)).toEqual(ids.slice(0, 12));
  });

  it("con ?page=2 y 20 vehículos trae los 8 restantes (CA2)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const ids = await seedVehicles(accountId, 20);

    const body = (await getMe(cookie, "?page=2")).json();

    expect(body).toMatchObject({ vehicleCount: 20, page: 2, pageCount: 2 });
    expect(idsOf(body)).toEqual(ids.slice(12));
  });

  it("con 12 vehículos hay una sola página (CA3)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const ids = await seedVehicles(accountId, 12);

    const body = (await getMe(cookie)).json();

    expect(body).toMatchObject({ vehicleCount: 12, page: 1, pageCount: 1 });
    expect(idsOf(body)).toEqual(ids);
  });

  it("con 13 vehículos hay 2 páginas y la segunda tiene 1 (RN2)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const ids = await seedVehicles(accountId, 13);

    const first = (await getMe(cookie)).json();
    const second = (await getMe(cookie, "?page=2")).json();

    expect(first).toMatchObject({ vehicleCount: 13, page: 1, pageCount: 2 });
    expect(idsOf(first)).toEqual(ids.slice(0, 12));
    expect(second).toMatchObject({ vehicleCount: 13, page: 2, pageCount: 2 });
    expect(idsOf(second)).toEqual([ids[12]]);
  });

  it("con 11 vehículos y ?page=2 responde la página 1 con los 11 (RN6)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const ids = await seedVehicles(accountId, 11);

    const body = (await getMe(cookie, "?page=2")).json();

    expect(body).toMatchObject({ vehicleCount: 11, page: 1, pageCount: 1 });
    expect(idsOf(body)).toEqual(ids);
  });

  it("con 20 vehículos y ?page=999999 responde la última página (RN6)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const ids = await seedVehicles(accountId, 20);

    const body = (await getMe(cookie, "?page=999999")).json();

    expect(body).toMatchObject({ vehicleCount: 20, page: 2, pageCount: 2 });
    expect(idsOf(body)).toEqual(ids.slice(12));
  });

  it("sin vehículos y con ?page=3 responde la página 1 vacía", async () => {
    const { cookie } = await seedAccountWithSession("ana@mail.com");

    const body = (await getMe(cookie, "?page=3")).json();

    expect(body).toEqual({
      email: "ana@mail.com",
      vehicleCount: 0,
      page: 1,
      pageCount: 1,
      vehicles: [],
    });
  });

  it("vehicleCount es el contador de la cuenta aunque la página no muestre todos (FR-007)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedVehicles(accountId, 15);
    const counter = await runSql<{ vehicle_count: number }>(
      "SELECT vehicle_count FROM accounts WHERE id = $1",
      [accountId]
    );

    const body = (await getMe(cookie, "?page=2")).json();

    expect(body.vehicleCount).toBe(counter.rows[0]!.vehicle_count);
    expect(body.vehicleCount).toBe(15);
    expect(body.vehicles).toHaveLength(3);
  });

  it("la página 2 trae solo las claves de la cuenta y de cada vehículo", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const ids = await seedVehicles(accountId, 13);
    await seedMileage(ids[12]!, 52300, "2026-12-08");

    const body = (await getMe(cookie, "?page=2")).json();

    expect(body.vehicles[0].currentMileage).toEqual({ km: 52300, date: "2026-12-08" });
    expect(Object.keys(body).toSorted()).toEqual([
      "email",
      "page",
      "pageCount",
      "vehicleCount",
      "vehicles",
    ]);
    expect(Object.keys(body.vehicles[0]).toSorted()).toEqual([
      "currentMileage",
      "id",
      "lastRecord",
      "plate",
      "recordCount",
    ]);
  });

  it.each([
    "?page=0",
    "?page=-1",
    "?page=abc",
    "?page=1.5",
    "?page=1234567",
    "?page=",
    "?page=01",
    "?page=1&page=2",
    "?pagina=1",
    "?q=aceite",
    "?page=1&q=aceite",
  ])("responde 400 invalidPayload con %s", async (query) => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedVehicles(accountId, 13);

    const response = await getMe(cookie, query);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: "invalidPayload" });
  });

  it.each([
    [0, ""],
    [12, ""],
    [13, ""],
    [20, ""],
    [0, "?page=2"],
    [12, "?page=2"],
    [13, "?page=2"],
    [20, "?page=2"],
  ])("hace 2 sentencias con %i vehículos de 100 services y %p", async (count, query) => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedVehicles(accountId, count);
    await seedServicesInAccount(accountId, 100);
    const queries = countQueries();

    const response = await getMe(cookie, query);

    expect(response.statusCode).toBe(200);
    expect(queries.count()).toBe(2);
  });

  it("la página 2 de una cuenta nunca trae vehículos de otra, aunque tengan la misma patente", async () => {
    const ana = await seedAccountWithSession("ana@mail.com");
    const juan = await seedAccountWithSession("juan@mail.com");
    const juanIds = await seedVehicles(juan.accountId, 20);
    const anaIds = await seedVehicles(ana.accountId, 14);

    const anaBody = (await getMe(ana.cookie, "?page=2")).json();
    const juanBody = (await getMe(juan.cookie, "?page=2")).json();

    expect(anaBody).toMatchObject({ vehicleCount: 14, page: 2, pageCount: 2 });
    expect(idsOf(anaBody)).toEqual(anaIds.slice(12));
    expect(anaBody.vehicles.map((item: Summary) => item.plate)).toEqual(
      juanBody.vehicles.slice(0, 2).map((item: Summary) => item.plate)
    );
    expect(idsOf(juanBody)).toEqual(juanIds.slice(12));
  });
});
