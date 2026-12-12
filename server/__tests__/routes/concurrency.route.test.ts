import { randomUUID } from "node:crypto";
import pg from "pg";

import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import PasswordService from "@/services/password.service";

import { resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import {
  seedEmailChange,
  readVehicleCount,
  seedAccount,
  seedMileage,
  seedServices,
  seedSession,
  seedVehicle,
  seedVehicles,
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

const waitForLockWaits = async (count: number, tries = 100): Promise<void> => {
  const result = await runSql<{ waiting: number }>(
    "SELECT count(*)::int AS waiting FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'"
  );
  if (result.rows[0]!.waiting >= count || tries === 0) return;
  await new Promise((resolve) => {
    setTimeout(resolve, 20);
  });
  await waitForLockWaits(count, tries - 1);
};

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
    const ids = (await send(app, "GET", `/api/vehicles/${vehicleId}`, computer))
      .json()
      .records.map((item: { id: number }) => item.id);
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

    const { records } = (await send(app, "GET", `/api/vehicles/${vehicleId}`, phone)).json();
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

    const [saved] = (await send(app, "GET", `/api/vehicles/${vehicleId}`, phone)).json().records;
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
    expect((await send(app, "GET", `/api/vehicles/${vehicleId}`, computer)).json().records).toEqual(
      []
    );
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

  it("un vehículo vuelto a agregar tiene otro id y el viejo responde vehicleNotFound (R7)", async () => {
    const { phone, computer } = await seedDevices();
    const oldId = (
      await send(app, "POST", "/api/vehicles", phone, {
        requestId: randomUUID(),
        plate: "AB 123 CD",
      })
    ).json().id;
    await send(app, "DELETE", `/api/vehicles/${oldId}`, phone);

    const newId = (
      await send(app, "POST", "/api/vehicles", phone, {
        requestId: randomUUID(),
        plate: "AB 123 CD",
      })
    ).json().id;
    const opened = await send(app, "GET", `/api/vehicles/${oldId}`, computer);
    const response = await send(app, "POST", `/api/vehicles/${oldId}/services`, computer, {
      requestId: randomUUID(),
      ...record(45000, "Computadora"),
    });

    expect(newId).not.toBe(oldId);
    expect(opened.statusCode).toBe(404);
    expect(opened.json()).toEqual({ code: "vehicleNotFound" });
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

    const { records } = (await send(app, "GET", `/api/vehicles/${vehicleId}`, computer)).json();
    expect(records.map((item: { workDone: string }) => item.workDone)).toEqual([
      "Desde el celular",
    ]);
  });
});

const addVehicle = (
  cookie: string,
  plate: string,
  requestId: string = randomUUID()
): Promise<LightMyRequestResponse> =>
  send(app, "POST", "/api/vehicles", cookie, { requestId, plate });

const expectConsistent = async (accountId: string): Promise<void> => {
  const { counter, rows } = await readVehicleCount(accountId);
  expect(counter).toBe(rows);
  const repeated = await runSql(
    "SELECT plate FROM vehicles WHERE account_id = $1 GROUP BY plate HAVING count(*) > 1",
    [accountId]
  );
  expect(repeated.rows).toEqual([]);
};

const statuses = (responses: LightMyRequestResponse[]): number[] =>
  responses.map((response) => response.statusCode).toSorted((a, b) => a - b);

const workDoneOf = (response: LightMyRequestResponse): string[] =>
  response.json<{ records: { workDone: string }[] }>().records.map((item) => item.workDone);

describe("varios vehículos desde dos dispositivos (RN5)", () => {
  it("la misma patente desde los dos agrega una sola y la otra recibe plateTaken (CA14, CL4)", async () => {
    const { accountId, phone, computer } = await seedDevices();

    const responses = await Promise.all([
      addVehicle(phone, "AB 123 CD"),
      addVehicle(computer, "AB 123 CD"),
    ]);

    expect(statuses(responses)).toEqual([201, 409]);
    expect(responses.find((response) => response.statusCode === 409)!.json()).toEqual({
      code: "plateTaken",
    });
    expect(await readVehicleCount(accountId)).toEqual({ counter: 1, rows: 1 });
    await expectConsistent(accountId);
  });

  it("con 19 vehículos, un alta desde cada uno agrega una sola (CL5)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    await seedVehicles(accountId, 19);

    const responses = await Promise.all([
      addVehicle(phone, "AB 123 CD"),
      addVehicle(computer, "AC 456 DE"),
    ]);

    expect(statuses(responses)).toEqual([201, 409]);
    expect(responses.find((response) => response.statusCode === 409)!.json()).toEqual({
      code: "vehicleLimitReached",
    });
    expect(await readVehicleCount(accountId)).toEqual({ counter: 20, rows: 20 });
    await expectConsistent(accountId);
  });

  it("con 5 vehículos, dos patentes distintas se agregan las dos al final, en el orden de sus id (CL15)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    await seedVehicles(accountId, 5);

    const responses = await Promise.all([
      addVehicle(phone, "AB 123 CD"),
      addVehicle(computer, "AC 456 DE"),
    ]);

    expect(statuses(responses)).toEqual([201, 201]);
    const added = responses
      .map((response) => response.json<{ id: number; plate: string }>())
      .toSorted((a, b) => a.id - b.id);
    const { vehicles } = (await send(app, "GET", "/api/me", phone)).json<{
      vehicles: { id: number; plate: string }[];
    }>();
    expect(vehicles).toHaveLength(7);
    expect(vehicles.slice(5).map((item) => ({ id: item.id, plate: item.plate }))).toEqual(added);
    await expectConsistent(accountId);
  });

  it("el mismo requestId desde los dos agrega uno solo y responde 201 y 200 con el mismo id (R4)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const requestId = randomUUID();

    const responses = await Promise.all([
      addVehicle(phone, "AB 123 CD", requestId),
      addVehicle(computer, "AB 123 CD", requestId),
    ]);

    expect(statuses(responses)).toEqual([200, 201]);
    expect(responses[0].json()).toEqual(responses[1].json());
    expect(await readVehicleCount(accountId)).toEqual({ counter: 1, rows: 1 });
    await expectConsistent(accountId);
  });

  it("dos correcciones del mismo vehículo dejan una de las dos patentes completa (CL16)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");

    const responses = await Promise.all([
      send(app, "PATCH", `/api/vehicles/${vehicleId}`, phone, { plate: "AC 456 DE" }),
      send(app, "PATCH", `/api/vehicles/${vehicleId}`, computer, { plate: "A 123 BCD" }),
    ]);

    expect(statuses(responses)).toEqual([200, 200]);
    const saved = await runSql<{ plate: string }>("SELECT plate FROM vehicles WHERE id = $1", [
      vehicleId,
    ]);
    expect(["AC 456 DE", "A 123 BCD"]).toContain(saved.rows[0]!.plate);
    await expectConsistent(accountId);
  });

  it("una corrección y un alta a la misma patente: una sola lo consigue y la otra recibe plateTaken (CL16)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "A 123 BCD");

    const responses = await Promise.all([
      send(app, "PATCH", `/api/vehicles/${vehicleId}`, phone, { plate: "AB 123 CD" }),
      addVehicle(computer, "AB 123 CD"),
    ]);

    const codes = statuses(responses);
    expect(codes.filter((code) => code === 409)).toHaveLength(1);
    expect(codes.filter((code) => code === 200 || code === 201)).toHaveLength(1);
    expect(responses.find((response) => response.statusCode === 409)!.json()).toEqual({
      code: "plateTaken",
    });
    const taken = await runSql("SELECT 1 FROM vehicles WHERE account_id = $1 AND plate = $2", [
      accountId,
      "AB 123 CD",
    ]);
    expect(taken.rows).toHaveLength(1);
    await expectConsistent(accountId);
  });

  it("dos eliminaciones del mismo vehículo responden 204 y bajan el contador una vez (CL14)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedVehicle(accountId, "A 123 BCD");

    const responses = await Promise.all([
      send(app, "DELETE", `/api/vehicles/${vehicleId}`, phone),
      send(app, "DELETE", `/api/vehicles/${vehicleId}`, computer),
    ]);

    expect(statuses(responses)).toEqual([204, 204]);
    expect(await readVehicleCount(accountId)).toEqual({ counter: 1, rows: 1 });
    await expectConsistent(accountId);
  });

  it("un alta y la eliminación de otro vehículo a la vez dejan el contador bien", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");

    const responses = await Promise.all([
      addVehicle(phone, "A 123 BCD"),
      send(app, "DELETE", `/api/vehicles/${vehicleId}`, computer),
    ]);

    expect(statuses(responses)).toEqual([201, 204]);
    expect(await readVehicleCount(accountId)).toEqual({ counter: 1, rows: 1 });
    await expectConsistent(accountId);
  });

  it("un service en cada vehículo desde cada dispositivo queda en su vehículo (escenario 4 de US6)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const first = await seedVehicle(accountId, "AB 123 CD");
    const second = await seedVehicle(accountId, "A 123 BCD");

    const responses = await Promise.all([
      send(app, "POST", `/api/vehicles/${first}/services`, phone, {
        requestId: randomUUID(),
        ...record(45000, "En AB 123 CD"),
      }),
      send(app, "POST", `/api/vehicles/${second}/services`, computer, {
        requestId: randomUUID(),
        ...record(46000, "En A 123 BCD"),
      }),
    ]);

    expect(statuses(responses)).toEqual([201, 201]);
    const [firstVehicle, secondVehicle] = await Promise.all([
      send(app, "GET", `/api/vehicles/${first}`, phone),
      send(app, "GET", `/api/vehicles/${second}`, phone),
    ]);
    expect(workDoneOf(firstVehicle)).toEqual(["En AB 123 CD"]);
    expect(workDoneOf(secondVehicle)).toEqual(["En A 123 BCD"]);
    await expectConsistent(accountId);
  });

  it("con A 123 BCD eliminado en el celular, la computadora recibe vehicleNotFound en todo y 204 al eliminarlo otra vez (CA15, CL6, CL14)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    await seedVehicle(accountId, "AB 123 CD");
    const vehicleId = await seedVehicle(accountId, "A 123 BCD");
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
      send(app, "GET", `/api/vehicles/${vehicleId}`, computer),
    ]);
    const again = await send(app, "DELETE", `/api/vehicles/${vehicleId}`, computer);

    expect(responses.map((response) => response.statusCode)).toEqual([404, 404, 404, 404, 404]);
    expect(responses.map((response) => response.json<{ code: string }>())).toEqual(
      Array.from({ length: 5 }, () => ({ code: "vehicleNotFound" }))
    );
    expect(again.statusCode).toBe(204);
    expect(await readVehicleCount(accountId)).toEqual({ counter: 1, rows: 1 });
    await expectConsistent(accountId);
  });

  it("eliminar la cuenta y uno de sus vehículos a la vez no deja nada a medias (R5)", async () => {
    const passwordHash = await PasswordService.hash("auto1234");
    const accountId = await seedAccount({ email: "ana@mail.com", passwordHash });
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedVehicle(accountId, "A 123 BCD");
    await seedServices(vehicleId, 2);
    const phone = sessionCookie(await seedSession(accountId));
    const computer = sessionCookie(await seedSession(accountId));

    await Promise.all([
      send(app, "POST", "/api/me/deletion", phone, { password: "auto1234" }),
      send(app, "DELETE", `/api/vehicles/${vehicleId}`, computer),
    ]);

    const account = await runSql("SELECT 1 FROM accounts WHERE id = $1", [accountId]);
    if (account.rows.length > 0) await expectConsistent(accountId);
    else {
      const left = await runSql("SELECT 1 FROM vehicles WHERE account_id = $1", [accountId]);
      expect(left.rows).toEqual([]);
    }
  });
});

describe("la cuenta desde dos dispositivos (v6)", () => {
  const confirmEmailChange = (token: string): Promise<LightMyRequestResponse> =>
    send(app, "POST", "/api/email-changes/confirmations", undefined, { token });

  const emailOf = async (accountId: string): Promise<string> => {
    const result = await runSql<{ email: string }>("SELECT email FROM accounts WHERE id = $1", [
      accountId,
    ]);
    return result.rows[0]!.email;
  };

  const countEvents = async (event: string): Promise<number> => {
    const result = await runSql<{ count: number }>(
      "SELECT count(*)::int AS count FROM activity_log WHERE event = $1",
      [event]
    );
    return result.rows[0]!.count;
  };

  it("dos contraseñas nuevas a la vez: gana una, la otra sesión se cierra y queda la del 204 (CL28)", async () => {
    const passwordHash = await PasswordService.hash("auto1234");
    const accountId = await seedAccount({ email: "ana@mail.com", passwordHash });
    const phone = sessionCookie(await seedSession(accountId));
    const computer = sessionCookie(await seedSession(accountId));

    const [fromPhone, fromComputer] = await Promise.all([
      send(app, "PUT", "/api/me/password", phone, {
        password: "auto1234",
        newPassword: "moto5678",
      }),
      send(app, "PUT", "/api/me/password", computer, {
        password: "auto1234",
        newPassword: "bici5678",
      }),
    ]);

    const codes = [fromPhone.statusCode, fromComputer.statusCode].toSorted();
    expect(codes).toEqual([204, 401]);
    const loser = fromPhone.statusCode === 401 ? fromPhone : fromComputer;
    expect(loser.json()).toEqual({ code: "sessionClosed" });
    const winner = fromPhone.statusCode === 204 ? "moto5678" : "bici5678";
    const loserPassword = winner === "moto5678" ? "bici5678" : "moto5678";
    const login = (password: string): Promise<LightMyRequestResponse> =>
      send(app, "POST", "/api/sessions", undefined, { email: "ana@mail.com", password });
    expect((await login(loserPassword)).statusCode).toBe(401);
    expect((await login(winner)).statusCode).toBe(200);
    const winnerCookie = fromPhone.statusCode === 204 ? phone : computer;
    const loserCookie = winnerCookie === phone ? computer : phone;
    expect((await send(app, "GET", "/api/me", winnerCookie)).statusCode).toBe(200);
    expect((await send(app, "GET", "/api/me", loserCookie)).statusCode).toBe(401);
    expect(await countEvents("password_changed")).toBe(1);
  });

  it("dos cuentas que abren a la vez el enlace del mismo email: una se lo queda y la otra recibe 409 (CA19)", async () => {
    const beto = await seedAccount({ email: "beto@mail.com" });
    const carla = await seedAccount({ email: "carla@mail.com" });
    const betoToken = await seedEmailChange(beto, "nuevo@mail.com");
    const carlaToken = await seedEmailChange(carla, "nuevo@mail.com");

    const responses = await Promise.all([
      confirmEmailChange(betoToken),
      confirmEmailChange(carlaToken),
    ]);

    expect(responses.map((response) => response.statusCode).toSorted()).toEqual([200, 409]);
    const loser = responses.find((response) => response.statusCode === 409)!;
    expect(loser.json()).toEqual({ code: "emailTaken" });
    const owners = await runSql<{ id: string }>(
      "SELECT id FROM accounts WHERE email = 'nuevo@mail.com'"
    );
    expect(owners.rows).toHaveLength(1);
    const pending = await runSql("SELECT 1 FROM email_changes");
    expect(pending.rows).toEqual([]);
    expect(await countEvents("email_changed")).toBe(1);
    const betoWon = responses[0].statusCode === 200;
    expect(await emailOf(beto)).toBe(betoWon ? "nuevo@mail.com" : "beto@mail.com");
    expect(await emailOf(carla)).toBe(betoWon ? "carla@mail.com" : "nuevo@mail.com");
  });

  it("si otra cuenta confirma el email mientras la confirmación espera, responde 409 y anula el pedido (CA19)", async () => {
    const carla = await seedAccount({ email: "carla@mail.com" });
    const dario = await seedAccount({ email: "dario@mail.com" });
    const carlaToken = await seedEmailChange(carla, "nuevo@mail.com");
    const other = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await other.connect();
    await other.query("BEGIN");
    await other.query("UPDATE accounts SET email = 'nuevo@mail.com' WHERE id = $1", [dario]);

    const waiting = confirmEmailChange(carlaToken);
    await waitForLockWaits(1);
    await other.query("COMMIT");
    await other.end();
    const response = await waiting;

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ code: "emailTaken" });
    expect(await emailOf(carla)).toBe("carla@mail.com");
    expect(await emailOf(dario)).toBe("nuevo@mail.com");
    const pending = await runSql("SELECT 1 FROM email_changes");
    expect(pending.rows).toEqual([]);
    expect(await countEvents("email_changed")).toBe(0);
  });
});

describe("el kilometraje desde dos dispositivos (v9)", () => {
  interface StoredMileage {
    km: number | null;
    date: string | null;
  }

  const storedMileage = async (vehicleId: number): Promise<StoredMileage> => {
    const result = await runSql<StoredMileage>(
      "SELECT current_km AS km, to_char(current_km_date, 'YYYY-MM-DD') AS date FROM vehicles WHERE id = $1",
      [vehicleId]
    );
    return result.rows[0]!;
  };

  const putMileage = (
    cookie: string,
    vehicleId: number,
    km: number,
    date: string
  ): Promise<LightMyRequestResponse> =>
    send(app, "PUT", `/api/vehicles/${vehicleId}/mileage`, cookie, { km, date });

  const addService = (
    cookie: string,
    vehicleId: number,
    km: number,
    date: string
  ): Promise<LightMyRequestResponse> =>
    send(app, "POST", `/api/vehicles/${vehicleId}/services`, cookie, {
      requestId: randomUUID(),
      date,
      km,
      workDone: "Cambio de aceite",
      costCents: null,
    });

  const seedService = async (vehicleId: number, km: number, date: string): Promise<number> => {
    const result = await runSql<{ id: number }>(
      "INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents) VALUES ($1, gen_random_uuid(), $2, $3, 'Service de prueba', NULL) RETURNING id",
      [vehicleId, date, km]
    );
    return result.rows[0]!.id;
  };

  it("dos cargas a mano a la vez dejan una de las dos completa, sin mezclar número y fecha (CL6)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");

    const responses = await Promise.all([
      putMileage(phone, vehicleId, 52300, "2026-12-08"),
      putMileage(computer, vehicleId, 52400, "2026-12-09"),
    ]);

    expect(responses.map((response) => response.statusCode)).toEqual([200, 200]);
    expect([
      { km: 52300, date: "2026-12-08" },
      { km: 52400, date: "2026-12-09" },
    ]).toContainEqual(await storedMileage(vehicleId));
  });

  it("con la carga a mano primero, el alta de un service de 55.000 espera y lo compara con lo guardado (CL13)", async () => {
    const { accountId, phone } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    const other = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await other.connect();
    await other.query("BEGIN");
    await other.query(
      "UPDATE vehicles SET current_km = 40000, current_km_date = '2026-12-01' WHERE id = $1",
      [vehicleId]
    );

    const adding = addService(phone, vehicleId, 55000, "2026-11-20");
    await waitForLockWaits(1);
    await other.query("COMMIT");
    await other.end();
    const response = await adding;

    expect(response.statusCode).toBe(201);
    expect(await storedMileage(vehicleId)).toEqual({ km: 55000, date: "2026-11-20" });
  });

  it("con el service de 55.000 primero, la carga a mano de 40.000 deja 40.000 con su fecha (CL13)", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    const added = await addService(phone, vehicleId, 55000, "2026-11-20");
    expect(added.statusCode).toBe(201);

    const response = await putMileage(computer, vehicleId, 40000, "2026-12-05");

    expect(response.statusCode).toBe(200);
    expect(await storedMileage(vehicleId)).toEqual({ km: 40000, date: "2026-12-05" });
  });

  it("la edición compara contra lo guardado: si otro ya dejó el service en 56.000, no sube el kilometraje (R6)", async () => {
    const { accountId, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    const serviceId = await seedService(vehicleId, 55000, "2026-11-20");
    await seedMileage(vehicleId, 40000, "2026-12-05");
    const other = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await other.connect();
    await other.query("BEGIN");
    await other.query("UPDATE services SET km = 56000 WHERE id = $1", [serviceId]);

    const editing = send(app, "PUT", `/api/vehicles/${vehicleId}/services/${serviceId}`, computer, {
      date: "2026-11-20",
      km: 56000,
      workDone: "Service de prueba",
      costCents: null,
    });
    await waitForLockWaits(1);
    await other.query("COMMIT");
    await other.end();
    const response = await editing;

    expect(response.statusCode).toBe(200);
    expect(await storedMileage(vehicleId)).toEqual({ km: 40000, date: "2026-12-05" });
  });

  it("si se elimina el vehículo mientras se edita un service, la edición espera y responde 404, sin 500", async () => {
    const { accountId, phone, computer } = await seedDevices();
    const vehicleId = await seedVehicle(accountId, "AB 123 CD");
    await seedServices(vehicleId, 1);
    const serviceId = await firstServiceId(vehicleId);
    await runSql("UPDATE services SET km = 55000, date = '2026-11-20' WHERE id = $1", [serviceId]);
    await seedMileage(vehicleId, 40000, "2026-12-05");
    const other = new pg.Client({ connectionString: process.env.DATABASE_URL });
    await other.connect();
    await other.query("BEGIN");
    await other.query("SELECT id FROM vehicles WHERE id = $1 FOR NO KEY UPDATE", [vehicleId]);

    const deleting = send(app, "DELETE", `/api/vehicles/${vehicleId}`, phone);
    await waitForLockWaits(1);
    const editing = send(
      app,
      "PUT",
      `/api/vehicles/${vehicleId}/services/${serviceId}`,
      computer,
      record(60000, "Cambio de aceite")
    );
    await waitForLockWaits(2);
    await other.query("COMMIT");
    await other.end();
    const [deleted, edited] = await Promise.all([deleting, editing]);

    expect(deleted.statusCode).toBe(204);
    expect(edited.statusCode).toBe(404);
    expect(edited.json()).toEqual({ code: "vehicleNotFound" });
    const vehicles = await runSql("SELECT 1 FROM vehicles WHERE id = $1", [vehicleId]);
    expect(vehicles.rows).toEqual([]);
    const services = await runSql("SELECT 1 FROM services WHERE vehicle_id = $1", [vehicleId]);
    expect(services.rows).toEqual([]);
  });
});
