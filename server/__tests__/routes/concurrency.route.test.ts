import { randomUUID } from "node:crypto";

import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import {
  seedAccount,
  seedServices,
  seedSession,
  seedVehicle,
  sessionCookie,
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

interface Devices {
  accountId: string;
  phone: string;
  computer: string;
}

const seedDevices = async (): Promise<Devices> => {
  const accountId = await seedAccount({ email: "ana@mail.com" });
  return {
    accountId,
    phone: sessionCookie(await seedSession(accountId)),
    computer: sessionCookie(await seedSession(accountId)),
  };
};

const record = (km: number, workDone: string): Record<string, unknown> => ({
  date: "2026-03-15",
  km,
  workDone,
  costCents: null,
});

const firstServiceId = async (vehicleId: number): Promise<number> => {
  const result = await runSql<{ id: number }>(
    "SELECT id FROM services WHERE vehicle_id = $1 ORDER BY id LIMIT 1",
    [vehicleId]
  );
  return result.rows[0]!.id;
};

describe("cambios desde dos dispositivos (RN7)", () => {
  it("guarda las dos altas hechas a la vez, en el orden de sus id (CA15)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");

    const [fromPhone, fromComputer] = await Promise.all([
      send(app, "POST", `/api/vehicles/${vehicleId}/services`, phone, {
        requestId: randomUUID(),
        ...record(45000, "Desde el celular"),
      }),
      send(app, "POST", `/api/vehicles/${vehicleId}/services`, computer, {
        requestId: randomUUID(),
        ...record(46000, "Desde la computadora"),
      }),
    ]);

    expect(fromPhone.statusCode).toBe(201);
    expect(fromComputer.statusCode).toBe(201);
    expect(fromPhone.json().id).not.toBe(fromComputer.json().id);
    const ids = (await send(app, "GET", "/api/me", computer))
      .json()
      .vehicle.records.map((item: { id: number }) => item.id);
    expect(ids).toEqual([...ids].toSorted((a: number, b: number) => a - b));
    expect(ids).toHaveLength(2);
  });

  it("queda completa la última edición, sin mezclar campos (CL4)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedServices(vehicleId, 1);
    const serviceId = await firstServiceId(vehicleId);
    const url = `/api/vehicles/${vehicleId}/services/${serviceId}`;

    await send(app, "PUT", url, phone, record(46000, "Celular"));
    await send(app, "PUT", url, computer, record(47000, "Computadora"));

    const records = (await send(app, "GET", "/api/me", phone)).json().vehicle.records;
    expect(records).toEqual([{ id: serviceId, ...record(47000, "Computadora") }]);
  });

  it("con dos ediciones a la vez queda una de las dos completa", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedServices(vehicleId, 1);
    const serviceId = await firstServiceId(vehicleId);
    const url = `/api/vehicles/${vehicleId}/services/${serviceId}`;

    await Promise.all([
      send(app, "PUT", url, phone, record(46000, "Celular")),
      send(app, "PUT", url, computer, record(47000, "Computadora")),
    ]);

    const [saved] = (await send(app, "GET", "/api/me", phone)).json().vehicle.records;
    expect([
      { id: serviceId, ...record(46000, "Celular") },
      { id: serviceId, ...record(47000, "Computadora") },
    ]).toContainEqual(saved);
  });

  it("editar un service eliminado en el otro dispositivo responde serviceNotFound y no reaparece (CL5)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedServices(vehicleId, 1);
    const serviceId = await firstServiceId(vehicleId);
    const url = `/api/vehicles/${vehicleId}/services/${serviceId}`;

    await send(app, "DELETE", url, phone);
    const response = await send(app, "PUT", url, computer, record(47000, "Computadora"));

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "serviceNotFound" });
    expect((await send(app, "GET", "/api/me", computer)).json().vehicle.records).toEqual([]);
  });

  it("con el vehículo eliminado en el celular, la computadora recibe vehicleNotFound en todo", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedServices(vehicleId, 1);
    const serviceId = await firstServiceId(vehicleId);
    await send(app, "DELETE", `/api/vehicles/${vehicleId}`, phone);

    const responses = await Promise.all([
      send(app, "POST", `/api/vehicles/${vehicleId}/services`, computer, {
        requestId: randomUUID(),
        ...record(47000, "Computadora"),
      }),
      send(
        app,
        "PUT",
        `/api/vehicles/${vehicleId}/services/${serviceId}`,
        computer,
        record(47000, "x")
      ),
      send(app, "DELETE", `/api/vehicles/${vehicleId}/services/${serviceId}`, computer),
      send(app, "PATCH", `/api/vehicles/${vehicleId}`, computer, { plate: "AC 456 DE" }),
    ]);

    for (const response of responses) {
      expect(response.statusCode).toBe(404);
      expect(response.json()).toEqual({ code: "vehicleNotFound" });
    }
  });

  it("eliminar dos veces el mismo service o el mismo vehículo responde 204 las dos veces (CL23)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedServices(vehicleId, 1);
    const serviceUrl = `/api/vehicles/${vehicleId}/services/${await firstServiceId(vehicleId)}`;

    const services = await Promise.all([
      send(app, "DELETE", serviceUrl, phone),
      send(app, "DELETE", serviceUrl, computer),
    ]);
    const vehicles = await Promise.all([
      send(app, "DELETE", `/api/vehicles/${vehicleId}`, phone),
      send(app, "DELETE", `/api/vehicles/${vehicleId}`, computer),
    ]);

    expect([...services, ...vehicles].map((response) => response.statusCode)).toEqual([
      204, 204, 204, 204,
    ]);
  });

  it("dos registros de patente a la vez dejan un solo vehículo con el mismo id (CL22)", async () => {
    const { phone, computer } = await seedDevices();

    const [first, second] = await Promise.all([
      send(app, "POST", "/api/vehicles", phone, { plate: "AB 123 CD" }),
      send(app, "POST", "/api/vehicles", computer, { plate: "AC 456 DE" }),
    ]);

    const vehicles = await runSql<{ plate: string }>("SELECT plate FROM vehicles");
    expect(vehicles.rows).toHaveLength(1);
    expect(["AB 123 CD", "AC 456 DE"]).toContain(vehicles.rows[0]!.plate);
    expect(first.json().id).toBe(second.json().id);
  });

  it("un vehículo vuelto a registrar tiene otro id y el viejo responde vehicleNotFound (R7)", async () => {
    const { phone, computer } = await seedDevices();
    const oldId = (await send(app, "POST", "/api/vehicles", phone, { plate: "AB 123 CD" })).json()
      .id;
    await send(app, "DELETE", `/api/vehicles/${oldId}`, phone);

    const newId = (await send(app, "POST", "/api/vehicles", phone, { plate: "AB 123 CD" })).json()
      .id;
    const response = await send(app, "POST", `/api/vehicles/${oldId}/services`, computer, {
      requestId: randomUUID(),
      ...record(45000, "Computadora"),
    });

    expect(newId).not.toBe(oldId);
    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "vehicleNotFound" });
  });

  it("un service cargado en el celular aparece en la computadora sin otro paso (escenario 6)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");

    await send(app, "POST", `/api/vehicles/${vehicleId}/services`, phone, {
      requestId: randomUUID(),
      ...record(45000, "Desde el celular"),
    });

    const records = (await send(app, "GET", "/api/me", computer)).json().vehicle.records;
    expect(records.map((item: { workDone: string }) => item.workDone)).toEqual([
      "Desde el celular",
    ]);
  });
});
