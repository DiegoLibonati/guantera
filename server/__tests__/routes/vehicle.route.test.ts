import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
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

const countServices = async (vehicleId: number): Promise<number> => {
  const result = await runSql<{ count: number }>(
    "SELECT count(*)::int AS count FROM services WHERE vehicle_id = $1",
    [vehicleId]
  );
  return result.rows[0]!.count;
};

describe("POST /api/vehicles", () => {
  it("registra la patente en 2 sentencias", async () => {
    const { cookie } = await seedAccountWithSession("ana@mail.com");
    const queries = countQueries();

    const response = await send(app, "POST", "/api/vehicles", cookie, { plate: "AB 123 CD" });

    expect(queries.count()).toBe(2);
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ id: expect.any(Number), plate: "AB 123 CD" });
    const rows = await runSql("SELECT 1 FROM vehicles");
    expect(rows.rows).toHaveLength(1);
  });

  it("conserva el id y los services si ya había un vehículo (CL22)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedServices(vehicleId, 2);

    const response = await send(app, "POST", "/api/vehicles", cookie, { plate: "AC 456 DE" });

    expect(response.json()).toEqual({ id: vehicleId, plate: "AC 456 DE" });
    expect(await countServices(vehicleId)).toBe(2);
  });

  it("responde 400 invalidPayload con una patente sin normalizar", async () => {
    const { cookie } = await seedAccountWithSession("ana@mail.com");

    const response = await send(app, "POST", "/api/vehicles", cookie, { plate: "ab 123 cd" });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: "invalidPayload" });
  });

  it("responde 401 noSession sin cookie", async () => {
    const response = await send(app, "POST", "/api/vehicles", undefined, { plate: "AB 123 CD" });

    expect(response.statusCode).toBe(401);
    expect(response.json()).toEqual({ code: "noSession" });
  });

  it("deja la misma patente en dos cuentas sin mezclar los datos (CA14, RN6)", async () => {
    const ana = await seedAccountWithSession("ana@mail.com");
    const juan = await seedAccountWithSession("juan@mail.com");
    await seedServices(await seedVehicle(ana.accountId, "AB 123 CD"), 5);

    await send(app, "POST", "/api/vehicles", juan.cookie, { plate: "AB 123 CD" });

    const juanMe = (await send(app, "GET", "/api/me", juan.cookie)).json();
    const anaMe = (await send(app, "GET", "/api/me", ana.cookie)).json();
    expect(juanMe.vehicle.records).toEqual([]);
    expect(anaMe.vehicle.records).toHaveLength(5);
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
  it("elimina el vehículo y sus services en 2 sentencias, y otra vez responde 204 (CL23)", async () => {
    const { accountId, cookie } = await seedAccountWithSession("ana@mail.com");
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedServices(vehicleId, 3);
    const queries = countQueries();

    const response = await send(app, "DELETE", `/api/vehicles/${vehicleId}`, cookie);

    expect(queries.count()).toBe(2);
    expect(response.statusCode).toBe(204);
    expect(await countServices(vehicleId)).toBe(0);
    expect((await send(app, "DELETE", `/api/vehicles/${vehicleId}`, cookie)).statusCode).toBe(204);
  });

  it("responde 204 con el vehículo de otra cuenta y ese vehículo sigue", async () => {
    const ana = await seedAccountWithSession("ana@mail.com");
    const juan = await seedAccountWithSession("juan@mail.com");
    const juanVehicle = await seedVehicle(juan.accountId, "AB 123 CD");

    const response = await send(app, "DELETE", `/api/vehicles/${juanVehicle}`, ana.cookie);

    expect(response.statusCode).toBe(204);
    expect((await runSql("SELECT 1 FROM vehicles WHERE id = $1", [juanVehicle])).rows).toHaveLength(
      1
    );
  });

  it("responde 400 invalidPayload con un id que no es válido", async () => {
    const { cookie } = await seedAccountWithSession("ana@mail.com");

    expect((await send(app, "DELETE", "/api/vehicles/abc", cookie)).statusCode).toBe(400);
  });
});
