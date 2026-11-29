import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { seedAccountWithSession, seedServices, seedVehicle } from "@tests/__mocks__/session.mock";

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

describe("GET /api/me", () => {
  it("sin cookie responde 401 noSession", async () => {
    const response = await getMe();

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ code: "noSession" });
  });

  it("una cuenta sin vehículo devuelve vehicle null (FR-015)", async () => {
    const { cookie } = await seedAccountWithSession("ana@mail.com");

    const response = await getMe(cookie);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ email: "ana@mail.com", vehicle: null });
  });

  it("devuelve el vehículo con sus services ordenados por id", async () => {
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
    const third = await insertService(
      vehicleId,
      "2025-06-01",
      15000,
      "Rotación de cubiertas",
      1200000
    );

    const response = await getMe(cookie);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      email: "ana@mail.com",
      vehicle: {
        id: vehicleId,
        plate: "AB 123 CD",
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
          {
            id: third,
            date: "2025-06-01",
            km: 15000,
            workDone: "Rotación de cubiertas",
            costCents: 1200000,
          },
        ],
      },
    });
  });

  it("no devuelve campos de más (FR-016)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedServices(vehicleId, 2);

    const body = (await getMe(cookie)).json();

    expect(Object.keys(body).toSorted()).toEqual(["email", "vehicle"]);
    expect(Object.keys(body.vehicle).toSorted()).toEqual(["id", "plate", "records"]);
    for (const record of body.vehicle.records) {
      expect(Object.keys(record).toSorted()).toEqual(["costCents", "date", "id", "km", "workDone"]);
    }
  });

  it("renueva la cookie con el mismo token y Max-Age de 400 días", async () => {
    const { token, cookie } = await seedAccountWithSession("ana@mail.com");

    const response = await getMe(cookie);

    expect(response.headers["set-cookie"]).toBe(
      `guantera=${token}; Max-Age=34560000; Path=/; HttpOnly; SameSite=Lax`
    );
  });

  it.each([1, 100])("hace 2 sentencias con %i services", async (count) => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    await seedServices(await seedVehicle(accountId, "AB 123 CD"), count);
    const queries = countQueries();

    const response = await getMe(cookie);

    expect(response.json().vehicle.records).toHaveLength(count);
    expect(queries.count()).toBe(2);
  });

  it("cada cuenta ve solo lo suyo (CA6)", async () => {
    const ana = await seedAccountWithSession("ana@mail.com");
    const juan = await seedAccountWithSession("juan@mail.com");
    await seedServices(await seedVehicle(ana.accountId, "AB 123 CD"), 3);
    await seedServices(await seedVehicle(juan.accountId, "AC 456 DE"), 1);

    const anaBody = (await getMe(ana.cookie)).json();
    const juanBody = (await getMe(juan.cookie)).json();

    expect(anaBody.email).toBe("ana@mail.com");
    expect(anaBody.vehicle.plate).toBe("AB 123 CD");
    expect(anaBody.vehicle.records).toHaveLength(3);
    expect(juanBody.email).toBe("juan@mail.com");
    expect(juanBody.vehicle.plate).toBe("AC 456 DE");
    expect(juanBody.vehicle.records).toHaveLength(1);
  });
});
