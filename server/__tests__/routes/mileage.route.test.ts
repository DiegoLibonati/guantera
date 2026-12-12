import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import { seedAccountWithSession, seedMileage, seedVehicle } from "@tests/__mocks__/session.mock";

let app: GuanteraApp;

beforeAll(async () => {
  app = buildApp();
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

beforeEach(resetDatabase);

interface Owner {
  accountId: string;
  cookie: string;
  vehicleId: number;
}

interface StoredMileage {
  current_km: number | null;
  current_km_date: string | null;
}

const seedOwner = async (email = "ana@mail.com", plate = "AB 123 CD"): Promise<Owner> => {
  const { accountId, cookie } = await seedAccountWithSession(email);
  return { accountId, cookie, vehicleId: await seedVehicle(accountId, plate) };
};

const mileagePath = (vehicleId: number | string): string => `/api/vehicles/${vehicleId}/mileage`;

const putMileage = (
  cookie: string | undefined,
  vehicleId: number | string,
  body: unknown
): Promise<LightMyRequestResponse> => send(app, "PUT", mileagePath(vehicleId), cookie, body);

const storedMileage = async (vehicleId: number): Promise<StoredMileage> => {
  const result = await runSql<StoredMileage>(
    "SELECT current_km, current_km_date FROM vehicles WHERE id = $1",
    [vehicleId]
  );
  return result.rows[0]!;
};

const utcDayFromToday = (days: number): string => {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days))
    .toISOString()
    .slice(0, 10);
};

describe("PUT /api/vehicles/:vehicleId/mileage", () => {
  describe("guarda (RN2 de v9)", () => {
    it("responde 200 con lo guardado, sin otras claves, y deja la fila con esos valores", async () => {
      const { cookie, vehicleId } = await seedOwner();

      const response = await putMileage(cookie, vehicleId, { km: 52300, date: "2026-12-08" });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ km: 52300, date: "2026-12-08" });
      expect(Object.keys(response.json()).toSorted()).toEqual(["date", "km"]);
      expect(await storedMileage(vehicleId)).toEqual({
        current_km: 52300,
        current_km_date: "2026-12-08",
      });
    });

    it("pisa un valor mayor: con 52.300, guardar 40.000 deja 40.000 (CL1, CA5)", async () => {
      const { cookie, vehicleId } = await seedOwner();
      await putMileage(cookie, vehicleId, { km: 52300, date: "2026-12-08" });

      const response = await putMileage(cookie, vehicleId, { km: 40000, date: "2026-12-08" });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ km: 40000, date: "2026-12-08" });
      expect(await storedMileage(vehicleId)).toEqual({
        current_km: 40000,
        current_km_date: "2026-12-08",
      });
    });

    it("el mismo número otro día deja la fecha nueva (CA6, CL6)", async () => {
      const { cookie, vehicleId } = await seedOwner();
      await putMileage(cookie, vehicleId, { km: 52300, date: "2026-12-08" });

      const response = await putMileage(cookie, vehicleId, { km: 52300, date: "2026-12-09" });

      expect(response.json()).toEqual({ km: 52300, date: "2026-12-09" });
      expect(await storedMileage(vehicleId)).toEqual({
        current_km: 52300,
        current_km_date: "2026-12-09",
      });
    });

    it.each([0, 2000000])("acepta %i km", async (km) => {
      const { cookie, vehicleId } = await seedOwner();

      const response = await putMileage(cookie, vehicleId, { km, date: "2026-12-08" });

      expect(response.statusCode).toBe(200);
      expect(await storedMileage(vehicleId)).toEqual({
        current_km: km,
        current_km_date: "2026-12-08",
      });
    });

    it("acepta una fecha anterior a la que tenía", async () => {
      const { cookie, vehicleId } = await seedOwner();
      await seedMileage(vehicleId, 52300, "2026-12-08");

      const response = await putMileage(cookie, vehicleId, { km: 53000, date: "2026-11-01" });

      expect(response.statusCode).toBe(200);
      expect(await storedMileage(vehicleId)).toEqual({
        current_km: 53000,
        current_km_date: "2026-11-01",
      });
    });

    it("acepta mañana en UTC, el margen de la fecha de un service", async () => {
      const { cookie, vehicleId } = await seedOwner();
      const tomorrow = utcDayFromToday(1);

      const response = await putMileage(cookie, vehicleId, { km: 52300, date: tomorrow });

      expect(response.statusCode).toBe(200);
      expect(response.json()).toEqual({ km: 52300, date: tomorrow });
    });
  });

  describe("errores", () => {
    it.each([
      ["km con decimales", { km: 52300.5, date: "2026-12-08" }],
      ["km negativo", { km: -1, date: "2026-12-08" }],
      ["km de más de 2.000.000", { km: 2000001, date: "2026-12-08" }],
      ["km null", { km: null, date: "2026-12-08" }],
      ["km como texto", { km: "52300", date: "2026-12-08" }],
      ["sin km", { date: "2026-12-08" }],
      ["sin date", { km: 52300 }],
      ["date DD/MM/AAAA", { km: 52300, date: "08/12/2026" }],
      ["date que no existe", { km: 52300, date: "2026-02-30" }],
      ["date anterior a 1900", { km: 52300, date: "1899-12-31" }],
      ["date de pasado mañana en UTC", { km: 52300, date: utcDayFromToday(2) }],
      ["una propiedad de más", { km: 52300, date: "2026-12-08", requestId: "x" }],
      ["un arreglo", [52300, "2026-12-08"]],
    ])("responde 400 invalidPayload con %s, sin cambiar la fila", async (_case, body) => {
      const { cookie, vehicleId } = await seedOwner();
      await seedMileage(vehicleId, 45000, "2026-11-01");

      const response = await putMileage(cookie, vehicleId, body);

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ code: "invalidPayload" });
      expect(await storedMileage(vehicleId)).toEqual({
        current_km: 45000,
        current_km_date: "2026-11-01",
      });
    });

    it.each(["abc", "0"])("responde 400 invalidPayload con vehicleId %p", async (vehicleId) => {
      const { cookie } = await seedOwner();

      const response = await putMileage(cookie, vehicleId, { km: 52300, date: "2026-12-08" });

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ code: "invalidPayload" });
    });

    it("responde 404 vehicleNotFound con el vehículo de otra cuenta, que no cambia (RN7)", async () => {
      const ana = await seedOwner("ana@mail.com");
      const juan = await seedOwner("juan@mail.com");
      await seedMileage(juan.vehicleId, 81000, "2026-11-30");

      const response = await putMileage(ana.cookie, juan.vehicleId, {
        km: 52300,
        date: "2026-12-08",
      });

      expect(response.statusCode).toBe(404);
      expect(response.json()).toEqual({ code: "vehicleNotFound" });
      expect(await storedMileage(juan.vehicleId)).toEqual({
        current_km: 81000,
        current_km_date: "2026-11-30",
      });
      expect(await storedMileage(ana.vehicleId)).toEqual({
        current_km: null,
        current_km_date: null,
      });
    });

    it("responde 404 vehicleNotFound con un vehículo que no existe (CL14)", async () => {
      const { cookie, vehicleId } = await seedOwner();

      const response = await putMileage(cookie, vehicleId + 1000, {
        km: 52300,
        date: "2026-12-08",
      });

      expect(response.statusCode).toBe(404);
      expect(response.json()).toEqual({ code: "vehicleNotFound" });
    });

    it("responde 404 vehicleNotFound con un vehículo eliminado desde otro dispositivo (RN7)", async () => {
      const { cookie, vehicleId } = await seedOwner();
      await send(app, "DELETE", `/api/vehicles/${vehicleId}`, cookie);

      const response = await putMileage(cookie, vehicleId, { km: 52300, date: "2026-12-08" });

      expect(response.statusCode).toBe(404);
      expect(response.json()).toEqual({ code: "vehicleNotFound" });
    });

    it("sin cookie responde 401 noSession", async () => {
      const { vehicleId } = await seedOwner();

      const response = await putMileage(undefined, vehicleId, { km: 52300, date: "2026-12-08" });

      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual({ code: "noSession" });
      expect(await storedMileage(vehicleId)).toEqual({ current_km: null, current_km_date: null });
    });

    it("responde 415 unsupportedMediaType sin JSON", async () => {
      const { cookie, vehicleId } = await seedOwner();

      const response = await app.inject({
        method: "PUT",
        url: mileagePath(vehicleId),
        headers: { cookie, "content-type": "text/plain" },
        payload: "52300",
      });

      expect(response.statusCode).toBe(415);
      expect(response.json()).toEqual({ code: "unsupportedMediaType" });
      expect(await storedMileage(vehicleId)).toEqual({ current_km: null, current_km_date: null });
    });

    it("responde 403 forbiddenOrigin desde otro origen", async () => {
      const { cookie, vehicleId } = await seedOwner();

      const response = await app.inject({
        method: "PUT",
        url: mileagePath(vehicleId),
        headers: { cookie, origin: "http://otro.test", "content-type": "application/json" },
        payload: JSON.stringify({ km: 52300, date: "2026-12-08" }),
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({ code: "forbiddenOrigin" });
      expect(await storedMileage(vehicleId)).toEqual({ current_km: null, current_km_date: null });
    });
  });

  describe("sentencias (contracts/api.md de v9)", () => {
    it("hace 2: la sesión y el UPDATE del vehículo", async () => {
      const { cookie, vehicleId } = await seedOwner();
      const queries = countQueries();

      const response = await putMileage(cookie, vehicleId, { km: 52300, date: "2026-12-08" });

      expect(response.statusCode).toBe(200);
      expect(queries.count()).toBe(2);
    });

    it("con el vehículo de otra cuenta también hace 2", async () => {
      const ana = await seedOwner("ana@mail.com");
      const juan = await seedOwner("juan@mail.com");
      const queries = countQueries();

      const response = await putMileage(ana.cookie, juan.vehicleId, {
        km: 52300,
        date: "2026-12-08",
      });

      expect(response.statusCode).toBe(404);
      expect(queries.count()).toBe(2);
    });

    it.each([
      ["el cuerpo inválido", { km: -1, date: "2026-12-08" }],
      ["la fecha inválida", { km: 52300, date: "2026-02-30" }],
    ])("con %s hace 1, solo la sesión", async (_case, body) => {
      const { cookie, vehicleId } = await seedOwner();
      const queries = countQueries();

      const response = await putMileage(cookie, vehicleId, body);

      expect(response.statusCode).toBe(400);
      expect(queries.count()).toBe(1);
    });
  });

  it("no escribe en activity_log (Assumptions de v9)", async () => {
    const { cookie, vehicleId } = await seedOwner();
    const before = await runSql<{ count: number }>(
      "SELECT count(*)::int AS count FROM activity_log"
    );

    await putMileage(cookie, vehicleId, { km: 52300, date: "2026-12-08" });
    await putMileage(cookie, vehicleId, { km: 52300.5, date: "2026-12-08" });

    const after = await runSql<{ count: number }>(
      "SELECT count(*)::int AS count FROM activity_log"
    );
    expect(after.rows).toEqual(before.rows);
  });
});
