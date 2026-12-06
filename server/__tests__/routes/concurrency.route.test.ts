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

  const waitForLockWait = async (tries = 100): Promise<void> => {
    const result = await runSql<{ waiting: number }>(
      "SELECT count(*)::int AS waiting FROM pg_stat_activity WHERE datname = current_database() AND wait_event = 'transactionid'"
    );
    if (result.rows[0]!.waiting > 0 || tries === 0) return;
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
    await waitForLockWait(tries - 1);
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
    await waitForLockWait();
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
