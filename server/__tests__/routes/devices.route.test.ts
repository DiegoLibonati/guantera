import { randomUUID } from "node:crypto";

import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { tokenHelper } from "@/helpers/token.helper";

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
  vehicleId: number;
  phone: { token: string; cookie: string };
  computer: { token: string; cookie: string };
}

const seedDevices = async (): Promise<Devices> => {
  const accountId = await seedAccount({ email: "ana@mail.com" });
  const vehicleId = await seedVehicle(accountId, "AB 123 CD");
  const phoneToken = await seedSession(accountId);
  const computerToken = await seedSession(accountId);
  return {
    accountId,
    vehicleId,
    phone: { token: phoneToken, cookie: sessionCookie(phoneToken) },
    computer: { token: computerToken, cookie: sessionCookie(computerToken) },
  };
};

describe("la misma cuenta en dos dispositivos", () => {
  it("un service cargado en el celular aparece en la computadora (CA5)", async () => {
    const { vehicleId, phone, computer } = await seedDevices();

    await send(app, "POST", `/api/vehicles/${vehicleId}/services`, phone.cookie, {
      requestId: randomUUID(),
      date: "2026-03-15",
      km: 45000,
      workDone: "Cambio de aceite",
      costCents: null,
    });

    const vehicle = (await send(app, "GET", `/api/vehicles/${vehicleId}`, computer.cookie)).json();
    expect(vehicle.records).toHaveLength(1);
    expect(vehicle.records[0].workDone).toBe("Cambio de aceite");
  });

  it("una sesión nueva en un dispositivo que nunca se usó ve la patente y los services (SC-005)", async () => {
    const { accountId, vehicleId } = await seedDevices();
    await seedServices(vehicleId, 3);
    const fresh = sessionCookie(await seedSession(accountId));

    const me = (await send(app, "GET", "/api/me", fresh)).json();
    const vehicle = (await send(app, "GET", `/api/vehicles/${vehicleId}`, fresh)).json();

    expect(me.vehicles).toEqual([
      {
        id: vehicleId,
        plate: "AB 123 CD",
        recordCount: 3,
        lastRecord: { date: "2020-01-04", km: 3000 },
        currentMileage: null,
      },
    ]);
    expect(vehicle.plate).toBe("AB 123 CD");
    expect(vehicle.records).toHaveLength(3);
  });

  it("cerrar una sesión no afecta a la otra", async () => {
    const { phone, computer } = await seedDevices();

    await runSql("DELETE FROM sessions WHERE token_hash = $1", [
      tokenHelper.hashToken(phone.token),
    ]);

    expect((await send(app, "GET", "/api/me", phone.cookie)).statusCode).toBe(401);
    expect((await send(app, "GET", "/api/me", computer.cookie)).statusCode).toBe(200);
  });

  it("una sesión de hace 29 días se renueva y una de hace 30 días y 1 minuto se cierra (RN5)", async () => {
    const { accountId, vehicleId, phone, computer } = await seedDevices();
    await seedServices(vehicleId, 2);
    await runSql(
      "UPDATE sessions SET last_seen_at = now() - interval '29 days' WHERE token_hash = $1",
      [tokenHelper.hashToken(phone.token)]
    );
    await runSql(
      "UPDATE sessions SET last_seen_at = now() - interval '30 days 1 minute' WHERE token_hash = $1",
      [tokenHelper.hashToken(computer.token)]
    );

    expect((await send(app, "GET", "/api/me", phone.cookie)).statusCode).toBe(200);
    const renewed = await runSql<{ fresh: boolean }>(
      "SELECT last_seen_at > now() - interval '1 minute' AS fresh FROM sessions WHERE token_hash = $1",
      [tokenHelper.hashToken(phone.token)]
    );
    expect(renewed.rows).toEqual([{ fresh: true }]);
    const closed = await send(app, "GET", "/api/me", computer.cookie);
    expect(closed.statusCode).toBe(401);
    expect(closed.json()).toEqual({ code: "sessionClosed" });
    const again = sessionCookie(await seedSession(accountId));
    expect(
      (await send(app, "GET", `/api/vehicles/${vehicleId}`, again)).json().records
    ).toHaveLength(2);
  });
});
