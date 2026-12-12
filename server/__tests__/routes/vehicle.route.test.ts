import { randomUUID } from "node:crypto";

import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import {
  readVehicleCount,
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

const countServices = async (vehicleId: number): Promise<number> => {
  const result = await runSql<{ count: number }>(
    "SELECT count(*)::int AS count FROM services WHERE vehicle_id = $1",
    [vehicleId]
  );
  return result.rows[0]!.count;
};

const insertService = async (
  vehicleId: number,
  date: string,
  km: number,
  workDone: string,
  costCents: number | null
): Promise<number> => {
  const result = await runSql<{ id: number }>(
    "INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents) VALUES ($1, gen_random_uuid(), $2, $3, $4, $5) RETURNING id",
    [vehicleId, date, km, workDone, costCents]
  );
  return result.rows[0]!.id;
};

const addVehicle = (
  cookie: string | undefined,
  plate: string,
  requestId: string = randomUUID()
): Promise<LightMyRequestResponse> =>
  send(app, "POST", "/api/vehicles", cookie, { requestId, plate });

const expectCounterMatches = async (accountId: string): Promise<void> => {
  const { counter, rows } = await readVehicleCount(accountId);
  expect(counter).toBe(rows);
};

const plates = async (cookie: string): Promise<string[]> => {
  const body = (await send(app, "GET", "/api/me", cookie)).json<{
    vehicles: { plate: string }[];
  }>();
  return body.vehicles.map((item) => item.plate);
};

describe("GET /api/vehicles/:vehicleId", () => {
  it("devuelve el vehículo con sus services ordenados por id y sin campos de más", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    const first = await insertService(
      vehicleId,
      "2026-03-15",
      45200,
      "Cambio de aceite y filtro de aceite",
      8500000
    );
    const second = await insertService(
      vehicleId,
      "2026-01-10",
      30000,
      "Service de los 30.000\nCambio de correa",
      null
    );

    const response = await send(app, "GET", `/api/vehicles/${vehicleId}`, cookie);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: vehicleId,
      plate: "AB 123 CD",
      currentMileage: null,
      records: [
        {
          id: first,
          date: "2026-03-15",
          km: 45200,
          workDone: "Cambio de aceite y filtro de aceite",
          costCents: 8500000,
        },
        {
          id: second,
          date: "2026-01-10",
          km: 30000,
          workDone: "Service de los 30.000\nCambio de correa",
          costCents: null,
        },
      ],
    });
    const body = response.json();
    expect(Object.keys(body).toSorted()).toEqual(["currentMileage", "id", "plate", "records"]);
    expect(Object.keys(body.records[0]).toSorted()).toEqual([
      "costCents",
      "date",
      "id",
      "km",
      "workDone",
    ]);
  });

  it("trae el kilometraje guardado, con solo km y date (RN6 de v9)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedServices(vehicleId, 2);
    await seedMileage(vehicleId, 52300, "2026-12-08");

    const body = (await send(app, "GET", `/api/vehicles/${vehicleId}`, cookie)).json();

    expect(body.currentMileage).toEqual({ km: 52300, date: "2026-12-08" });
    expect(Object.keys(body).toSorted()).toEqual(["currentMileage", "id", "plate", "records"]);
    expect(Object.keys(body.currentMileage).toSorted()).toEqual(["date", "km"]);
  });

  it.each([1, 100])("hace 2 sentencias con %i services", async (count) => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedServices(vehicleId, count);
    await seedMileage(vehicleId, 52300, "2026-12-08");
    const queries = countQueries();

    const response = await send(app, "GET", `/api/vehicles/${vehicleId}`, cookie);

    expect(response.json().records).toHaveLength(count);
    expect(response.json().currentMileage).toEqual({ km: 52300, date: "2026-12-08" });
    expect(queries.count()).toBe(2);
  });

  it("en una cuenta con 20 vehículos trae solo los services del pedido", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const ids = await seedVehicles(accountId, 20);
    await seedServicesInAccount(accountId, 3);
    const target = ids[7]!;
    await insertService(target, "2026-03-15", 45200, "Solo de este", null);

    const body = (await send(app, "GET", `/api/vehicles/${target}`, cookie)).json();

    expect(body.id).toBe(target);
    expect(body.plate).toBe("HZ 007 ZZ");
    expect(body.records).toHaveLength(4);
    const owners = await runSql<{ vehicle_id: number }>(
      "SELECT DISTINCT vehicle_id FROM services WHERE id = ANY($1::bigint[])",
      [body.records.map((item: { id: number }) => item.id)]
    );
    expect(owners.rows).toEqual([{ vehicle_id: target }]);
  });

  it("responde 404 vehicleNotFound sin datos con el vehículo de otra cuenta (CL8)", async () => {
    const ana = await seedAccountWithSession("ana@mail.com");
    const juan = await seedAccountWithSession("juan@mail.com");
    const juanVehicle = await seedVehicle(juan.accountId, "AB 123 CD");
    await seedServices(juanVehicle, 2);
    await seedMileage(juanVehicle, 52300, "2026-12-08");

    const response = await send(app, "GET", `/api/vehicles/${juanVehicle}`, ana.cookie);

    expect(response.statusCode).toBe(404);
    expect(response.body).toBe('{"code":"vehicleNotFound"}');
  });

  it("responde 404 vehicleNotFound con un vehículo que no existe", async () => {
    const { cookie } = await seedAccountWithSession("ana@mail.com");

    const response = await send(app, "GET", "/api/vehicles/999", cookie);

    expect(response.statusCode).toBe(404);
    expect(response.body).toBe('{"code":"vehicleNotFound"}');
  });

  it.each(["abc", "0", "9007199254740992"])(
    "responde 400 invalidPayload con el id %p",
    async (id) => {
      const { cookie } = await seedAccountWithSession("ana@mail.com");

      const response = await send(app, "GET", `/api/vehicles/${id}`, cookie);

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ code: "invalidPayload" });
    }
  );

  it("responde 401 noSession sin cookie", async () => {
    const response = await send(app, "GET", "/api/vehicles/1");

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ code: "noSession" });
  });

  it("responde con Cache-Control: no-store una sola vez", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");

    const response = await send(app, "GET", `/api/vehicles/${vehicleId}`, cookie);

    expect(response.headers["cache-control"]).toBe("no-store");
  });
});

describe("POST /api/vehicles", () => {
  it("agrega el vehículo en 2 sentencias y sube el contador", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const queries = countQueries();

    const response = await addVehicle(cookie, "AB 123 CD");

    expect(queries.count()).toBe(2);
    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({ id: expect.any(Number), plate: "AB 123 CD" });
    expect(await readVehicleCount(accountId)).toEqual({ counter: 1, rows: 1 });
  });

  it("un segundo vehículo queda segundo en la lista, sin services (CA3)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await addVehicle(cookie, "AB 123 CD");

    const response = await addVehicle(cookie, "A 123 BCD");

    expect(response.statusCode).toBe(201);
    const { vehicles } = (await send(app, "GET", "/api/me", cookie)).json();
    expect(vehicles[1]).toEqual({
      id: response.json().id,
      plate: "A 123 BCD",
      recordCount: 0,
      lastRecord: null,
      currentMileage: null,
    });
    await expectCounterMatches(accountId);
  });

  it("con el mismo requestId responde 200 con el mismo vehículo, en 3 sentencias y sin agregar otro (R4)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const requestId = randomUUID();
    const first = await addVehicle(cookie, "AB 123 CD", requestId);
    const queries = countQueries();

    const again = await addVehicle(cookie, "AB 123 CD", requestId);

    expect(queries.count()).toBe(3);
    expect(again.statusCode).toBe(200);
    expect(again.json()).toEqual(first.json());
    expect(await readVehicleCount(accountId)).toEqual({ counter: 1, rows: 1 });
  });

  it("con una patente que ya está en la cuenta responde 409 plateTaken en 3 sentencias (CA9, CL1)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await addVehicle(cookie, "AB 123 CD");
    const queries = countQueries();

    const response = await addVehicle(cookie, "AB 123 CD");

    expect(queries.count()).toBe(3);
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ code: "plateTaken" });
    expect(await readVehicleCount(accountId)).toEqual({ counter: 1, rows: 1 });
  });

  it("con 19 vehículos agrega el número 20 (escenario 7 de US1)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedVehicles(accountId, 19);

    const response = await addVehicle(cookie, "AB 123 CD");

    expect(response.statusCode).toBe(201);
    expect(await readVehicleCount(accountId)).toEqual({ counter: 20, rows: 20 });
  });

  it("con 20 vehículos responde 409 vehicleLimitReached en 3 sentencias, sin fila nueva (CA11, CL3)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedVehicles(accountId, 20);
    const queries = countQueries();

    const response = await addVehicle(cookie, "AB 123 CD");

    expect(queries.count()).toBe(3);
    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ code: "vehicleLimitReached" });
    expect(await readVehicleCount(accountId)).toEqual({ counter: 20, rows: 20 });
  });

  it("con 20 vehículos y la patente repetida gana vehicleLimitReached (RN1)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedVehicles(accountId, 20);

    const response = await addVehicle(cookie, "AZ 000 ZZ");

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ code: "vehicleLimitReached" });
    await expectCounterMatches(accountId);
  });

  it("con 20 vehículos, repetir el requestId del número 20 responde 200 con ese vehículo (R4)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedVehicles(accountId, 19);
    const requestId = randomUUID();
    const twentieth = await addVehicle(cookie, "AB 123 CD", requestId);

    const again = await addVehicle(cookie, "AB 123 CD", requestId);

    expect(twentieth.statusCode).toBe(201);
    expect(again.statusCode).toBe(200);
    expect(again.json()).toEqual(twentieth.json());
    expect(await readVehicleCount(accountId)).toEqual({ counter: 20, rows: 20 });
  });

  it("eliminar un vehículo y volver a agregarlo da otro id, sin services y último en la lista (CL12)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const oldId = (await addVehicle(cookie, "AB 123 CD")).json().id;
    await seedServices(oldId, 3);
    await addVehicle(cookie, "A 123 BCD");
    await send(app, "DELETE", `/api/vehicles/${oldId}`, cookie);

    const response = await addVehicle(cookie, "AB 123 CD");

    expect(response.statusCode).toBe(201);
    const newId = response.json().id;
    expect(newId).not.toBe(oldId);
    const { vehicles } = (await send(app, "GET", "/api/me", cookie)).json();
    expect(vehicles.at(-1)).toEqual({
      id: newId,
      plate: "AB 123 CD",
      recordCount: 0,
      lastRecord: null,
      currentMileage: null,
    });
    await expectCounterMatches(accountId);
  });

  it("la misma patente en dos cuentas se agrega en las dos sin mezclar los services (RN6 de v2)", async () => {
    const ana = await seedAccountWithSession("ana@mail.com");
    const juan = await seedAccountWithSession("juan@mail.com");
    const anaResponse = await addVehicle(ana.cookie, "AB 123 CD");
    await seedServices(anaResponse.json().id, 5);

    const juanResponse = await addVehicle(juan.cookie, "AB 123 CD");

    expect(anaResponse.statusCode).toBe(201);
    expect(juanResponse.statusCode).toBe(201);
    const juanVehicle = (
      await send(app, "GET", `/api/vehicles/${juanResponse.json().id}`, juan.cookie)
    ).json();
    const anaVehicle = (
      await send(app, "GET", `/api/vehicles/${anaResponse.json().id}`, ana.cookie)
    ).json();
    expect(juanVehicle.records).toEqual([]);
    expect(anaVehicle.records).toHaveLength(5);
    await expectCounterMatches(ana.accountId);
    await expectCounterMatches(juan.accountId);
  });

  it.each([
    ["una patente sin normalizar", { requestId: randomUUID(), plate: "ab 123 cd" }],
    ["sin requestId", { plate: "AB 123 CD" }],
    ["un requestId en mayúsculas", { requestId: randomUUID().toUpperCase(), plate: "AB 123 CD" }],
    ["un requestId que no es un UUID", { requestId: "abc", plate: "AB 123 CD" }],
    ["campos de más", { requestId: randomUUID(), plate: "AB 123 CD", extra: 1 }],
  ])("responde 400 invalidPayload con %s", async (_label, payload) => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");

    const response = await send(app, "POST", "/api/vehicles", cookie, payload);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: "invalidPayload" });
    expect(await readVehicleCount(accountId)).toEqual({ counter: 0, rows: 0 });
  });

  it("responde 401 noSession sin cookie", async () => {
    const response = await addVehicle(undefined, "AB 123 CD");

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ code: "noSession" });
  });
});

describe("PATCH /api/vehicles/:vehicleId", () => {
  it("corrige la patente en 2 sentencias", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    const queries = countQueries();

    const response = await send(app, "PATCH", `/api/vehicles/${vehicleId}`, cookie, {
      plate: "AC 456 DE",
    });

    expect(queries.count()).toBe(2);
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ id: vehicleId, plate: "AC 456 DE" });
  });

  it("a la patente de otro vehículo de la cuenta responde 409 plateTaken y queda la anterior (CA10, CL2)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedVehicle(accountId, "AB 123 CD");
    const second = await seedVehicle(accountId, "A 123 BCD");

    const response = await send(app, "PATCH", `/api/vehicles/${second}`, cookie, {
      plate: "AB 123 CD",
    });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ code: "plateTaken" });
    expect(await plates(cookie)).toEqual(["AB 123 CD", "A 123 BCD"]);
  });

  it("corregir la patente mantiene el kilometraje y su fecha (CL8 de v9)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedMileage(vehicleId, 52300, "2026-12-08");

    const response = await send(app, "PATCH", `/api/vehicles/${vehicleId}`, cookie, {
      plate: "AC 456 DE",
    });

    expect(response.statusCode).toBe(200);
    const stored = await runSql(
      "SELECT plate, current_km, current_km_date FROM vehicles WHERE id = $1",
      [vehicleId]
    );
    expect(stored.rows).toEqual([
      { plate: "AC 456 DE", current_km: 52300, current_km_date: "2026-12-08" },
    ]);
    const body = (await send(app, "GET", `/api/vehicles/${vehicleId}`, cookie)).json();
    expect(body.currentMileage).toEqual({ km: 52300, date: "2026-12-08" });
  });

  it("a la misma patente responde 200 (CL9)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "A 123 BCD");

    const response = await send(app, "PATCH", `/api/vehicles/${vehicleId}`, cookie, {
      plate: "A 123 BCD",
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ id: vehicleId, plate: "A 123 BCD" });
  });

  it("corregir no cambia el id ni el orden en la lista (FR-007)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const first = await seedVehicle(accountId, "AB 123 CD");
    const second = await seedVehicle(accountId, "A 123 BCD");

    await send(app, "PATCH", `/api/vehicles/${first}`, cookie, { plate: "AC 456 DE" });

    const { vehicles } = (await send(app, "GET", "/api/me", cookie)).json();
    expect(vehicles.map((item: { id: number; plate: string }) => [item.id, item.plate])).toEqual([
      [first, "AC 456 DE"],
      [second, "A 123 BCD"],
    ]);
  });

  it("responde 404 vehicleNotFound con el vehículo de otra cuenta y no lo cambia", async () => {
    const ana = await seedAccountWithSession("ana@mail.com");
    const juan = await seedAccountWithSession("juan@mail.com");
    const juanVehicle = await seedVehicle(juan.accountId, "AB 123 CD");

    const response = await send(app, "PATCH", `/api/vehicles/${juanVehicle}`, ana.cookie, {
      plate: "AC 456 DE",
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "vehicleNotFound" });
    const plate = await runSql<{ plate: string }>("SELECT plate FROM vehicles WHERE id = $1", [
      juanVehicle,
    ]);
    expect(plate.rows).toEqual([{ plate: "AB 123 CD" }]);
  });

  it("responde 404 vehicleNotFound con un vehículo que no existe", async () => {
    const { cookie } = await seedAccountWithSession("ana@mail.com");

    const response = await send(app, "PATCH", "/api/vehicles/999", cookie, { plate: "AC 456 DE" });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "vehicleNotFound" });
  });

  it.each(["abc", "0", "9007199254740992"])(
    "responde 400 invalidPayload con el id %p",
    async (id) => {
      const { cookie } = await seedAccountWithSession("ana@mail.com");

      const response = await send(app, "PATCH", `/api/vehicles/${id}`, cookie, {
        plate: "AC 456 DE",
      });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ code: "invalidPayload" });
    }
  );
});

describe("DELETE /api/vehicles/:vehicleId", () => {
  it("elimina el vehículo y sus services en 2 sentencias y baja el contador", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedVehicle(accountId, "A 123 BCD");
    await seedServices(vehicleId, 3);
    const queries = countQueries();

    const response = await send(app, "DELETE", `/api/vehicles/${vehicleId}`, cookie);

    expect(queries.count()).toBe(2);
    expect(response.statusCode).toBe(204);
    expect(await countServices(vehicleId)).toBe(0);
    expect(await readVehicleCount(accountId)).toEqual({ counter: 1, rows: 1 });
  });

  it("otra vez responde 204 y el contador no cambia (CL14)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedVehicle(accountId, "A 123 BCD");
    await send(app, "DELETE", `/api/vehicles/${vehicleId}`, cookie);

    const response = await send(app, "DELETE", `/api/vehicles/${vehicleId}`, cookie);

    expect(response.statusCode).toBe(204);
    expect(await readVehicleCount(accountId)).toEqual({ counter: 1, rows: 1 });
  });

  it("responde 204 con el vehículo de otra cuenta, y ese vehículo y su contador siguen", async () => {
    const ana = await seedAccountWithSession("ana@mail.com");
    const juan = await seedAccountWithSession("juan@mail.com");
    const juanVehicle = await seedVehicle(juan.accountId, "AB 123 CD");

    const response = await send(app, "DELETE", `/api/vehicles/${juanVehicle}`, ana.cookie);

    expect(response.statusCode).toBe(204);
    expect((await runSql("SELECT 1 FROM vehicles WHERE id = $1", [juanVehicle])).rows).toHaveLength(
      1
    );
    expect(await readVehicleCount(juan.accountId)).toEqual({ counter: 1, rows: 1 });
    expect(await readVehicleCount(ana.accountId)).toEqual({ counter: 0, rows: 0 });
  });

  it("los demás vehículos de la cuenta conservan todos sus services (FR-008)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const first = await seedVehicle(accountId, "AB 123 CD");
    const second = await seedVehicle(accountId, "A 123 BCD");
    const third = await seedVehicle(accountId, "123 ABC");
    await seedServicesInAccount(accountId, 4);

    await send(app, "DELETE", `/api/vehicles/${second}`, cookie);

    expect(await countServices(first)).toBe(4);
    expect(await countServices(second)).toBe(0);
    expect(await countServices(third)).toBe(4);
    await expectCounterMatches(accountId);
  });

  it("con 20, eliminar uno deja 19 y después se puede agregar otro (escenario 8 de US5)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const ids = await seedVehicles(accountId, 20);

    await send(app, "DELETE", `/api/vehicles/${ids[3]!}`, cookie);
    expect(await readVehicleCount(accountId)).toEqual({ counter: 19, rows: 19 });
    const response = await addVehicle(cookie, "AB 123 CD");

    expect(response.statusCode).toBe(201);
    expect(await readVehicleCount(accountId)).toEqual({ counter: 20, rows: 20 });
  });

  it("responde 400 invalidPayload con un id que no es válido", async () => {
    const { cookie } = await seedAccountWithSession("ana@mail.com");

    expect((await send(app, "DELETE", "/api/vehicles/abc", cookie)).statusCode).toBe(400);
  });
});
