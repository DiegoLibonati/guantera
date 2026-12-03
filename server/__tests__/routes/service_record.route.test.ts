import { randomUUID } from "node:crypto";

import type { LightMyRequestResponse } from "fastify";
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

const validData = {
  date: "2026-03-15",
  km: 45000,
  workDone: "Cambio de aceite y filtro de aceite",
  costCents: 8500000,
};

interface Owner {
  accountId: string;
  cookie: string;
  vehicleId: number;
}

const seedOwner = async (email = "ana@mail.com"): Promise<Owner> => {
  const { accountId, cookie } = await seedAccountWithSession(email);
  return { accountId, cookie, vehicleId: await seedVehicle(accountId, "AB 123 CD") };
};

const countServices = async (): Promise<number> => {
  const result = await runSql<{ count: number }>("SELECT count(*)::int AS count FROM services");
  return result.rows[0]!.count;
};

const firstServiceId = async (vehicleId: number): Promise<number> => {
  const result = await runSql<{ id: number }>(
    "SELECT id FROM services WHERE vehicle_id = $1 ORDER BY id LIMIT 1",
    [vehicleId]
  );
  return result.rows[0]!.id;
};

describe("POST /api/vehicles/:vehicleId/services", () => {
  it("guarda el service y responde 201 con las cinco claves", async () => {
    const { cookie, vehicleId } = await seedOwner();

    const response = await send(app, "POST", `/api/vehicles/${vehicleId}/services`, cookie, {
      requestId: randomUUID(),
      ...validData,
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toEqual({ id: expect.any(Number), ...validData });
    expect(Object.keys(response.json()).toSorted()).toEqual([
      "costCents",
      "date",
      "id",
      "km",
      "workDone",
    ]);
  });

  it("con el mismo requestId otra vez responde 200 con el mismo id y una sola fila (R8)", async () => {
    const { cookie, vehicleId } = await seedOwner();
    const body = { requestId: randomUUID(), ...validData };
    const first = await send(app, "POST", `/api/vehicles/${vehicleId}/services`, cookie, body);

    const second = await send(app, "POST", `/api/vehicles/${vehicleId}/services`, cookie, body);

    expect(second.statusCode).toBe(200);
    expect(second.json().id).toBe(first.json().id);
    expect(await countServices()).toBe(1);
  });

  it("con el mismo requestId a la vez guarda una sola fila y los dos reciben el mismo id", async () => {
    const { cookie, vehicleId } = await seedOwner();
    const body = { requestId: randomUUID(), ...validData };

    const responses = await Promise.all([
      send(app, "POST", `/api/vehicles/${vehicleId}/services`, cookie, body),
      send(app, "POST", `/api/vehicles/${vehicleId}/services`, cookie, body),
    ]);

    expect(await countServices()).toBe(1);
    expect(responses[0].json().id).toBe(responses[1].json().id);
    expect(responses.map((response) => response.statusCode).toSorted()).toEqual([200, 201]);
  });

  it("con otro requestId guarda otra fila (CL32)", async () => {
    const { cookie, vehicleId } = await seedOwner();

    await send(app, "POST", `/api/vehicles/${vehicleId}/services`, cookie, {
      requestId: randomUUID(),
      ...validData,
    });
    await send(app, "POST", `/api/vehicles/${vehicleId}/services`, cookie, {
      requestId: randomUUID(),
      ...validData,
    });

    expect(await countServices()).toBe(2);
  });

  it.each([
    ["date", "2026-02-30"],
    ["date", "15/03/2026"],
    ["date", "1899-12-31"],
    ["date", "2999-01-01"],
    ["km", -1],
    ["km", 2000001],
    ["km", 45000.5],
    ["km", "45000"],
    ["workDone", ""],
    ["workDone", " Cambio"],
    ["workDone", "Cambio "],
    ["workDone", "a".repeat(501)],
    ["workDone", Array.from({ length: 21 }, () => "a").join("\n")],
    ["workDone", "Cambio \u{1F697}"],
    ["workDone", "Revisión"],
    ["workDone", "Cambio\tde aceite"],
    ["costCents", -1],
    ["costCents", 100000000000],
    ["costCents", 850.5],
    ["costCents", "8500000"],
    ["requestId", "no-es-un-uuid"],
    ["requestId", randomUUID().toUpperCase()],
    ["extra", true],
  ])("responde 400 invalidPayload con %s = %p", async (field, value) => {
    const { cookie, vehicleId } = await seedOwner();

    const response = await send(app, "POST", `/api/vehicles/${vehicleId}/services`, cookie, {
      requestId: randomUUID(),
      ...validData,
      [field]: value,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: "invalidPayload" });
    expect(await countServices()).toBe(0);
  });

  it("responde 404 vehicleNotFound con el vehículo de otra cuenta y no guarda nada", async () => {
    const ana = await seedOwner("ana@mail.com");
    const juan = await seedOwner("juan@mail.com");

    const response = await send(
      app,
      "POST",
      `/api/vehicles/${juan.vehicleId}/services`,
      ana.cookie,
      {
        requestId: randomUUID(),
        ...validData,
      }
    );

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "vehicleNotFound" });
    expect(await countServices()).toBe(0);
  });

  it.each([1, 100])("hace 2 sentencias con %i services en el vehículo", async (count) => {
    const { cookie, vehicleId } = await seedOwner();
    await seedServices(vehicleId, count);
    const queries = countQueries();

    await send(app, "POST", `/api/vehicles/${vehicleId}/services`, cookie, {
      requestId: randomUUID(),
      ...validData,
    });

    expect(queries.count()).toBe(2);
  });
});

describe("PUT /api/vehicles/:vehicleId/services/:serviceId", () => {
  it("edita los cuatro campos y responde con el record completo", async () => {
    const { cookie, vehicleId } = await seedOwner();
    await seedServices(vehicleId, 1);
    const serviceId = await firstServiceId(vehicleId);
    const data = {
      date: "2026-01-10",
      km: 30000,
      workDone: "Service\nCambio de correa",
      costCents: null,
    };

    const response = await send(
      app,
      "PUT",
      `/api/vehicles/${vehicleId}/services/${serviceId}`,
      cookie,
      data
    );

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ id: serviceId, ...data });
  });

  it("responde 404 serviceNotFound con un service de otro vehículo o que no existe", async () => {
    const ana = await seedOwner("ana@mail.com");
    const juan = await seedOwner("juan@mail.com");
    await seedServices(juan.vehicleId, 1);
    const juanService = await firstServiceId(juan.vehicleId);

    const other = await send(
      app,
      "PUT",
      `/api/vehicles/${ana.vehicleId}/services/${juanService}`,
      ana.cookie,
      validData
    );
    const missing = await send(
      app,
      "PUT",
      `/api/vehicles/${ana.vehicleId}/services/999`,
      ana.cookie,
      validData
    );

    expect(other.statusCode).toBe(404);
    expect(other.json()).toEqual({ code: "serviceNotFound" });
    expect(missing.json()).toEqual({ code: "serviceNotFound" });
  });

  it("responde 404 vehicleNotFound con el vehículo de otra cuenta", async () => {
    const ana = await seedOwner("ana@mail.com");
    const juan = await seedOwner("juan@mail.com");
    await seedServices(juan.vehicleId, 1);
    const juanService = await firstServiceId(juan.vehicleId);

    const response = await send(
      app,
      "PUT",
      `/api/vehicles/${juan.vehicleId}/services/${juanService}`,
      ana.cookie,
      validData
    );

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "vehicleNotFound" });
  });

  it.each([1, 100])("hace 2 sentencias con %i services en el vehículo", async (count) => {
    const { cookie, vehicleId } = await seedOwner();
    await seedServices(vehicleId, count);
    const serviceId = await firstServiceId(vehicleId);
    const queries = countQueries();

    await send(app, "PUT", `/api/vehicles/${vehicleId}/services/${serviceId}`, cookie, validData);

    expect(queries.count()).toBe(2);
  });
});

describe("DELETE /api/vehicles/:vehicleId/services/:serviceId", () => {
  it("elimina el service y otra vez responde 204 (CL23)", async () => {
    const { cookie, vehicleId } = await seedOwner();
    await seedServices(vehicleId, 1);
    const serviceId = await firstServiceId(vehicleId);
    const queries = countQueries();

    const response = await send(
      app,
      "DELETE",
      `/api/vehicles/${vehicleId}/services/${serviceId}`,
      cookie
    );

    expect(queries.count()).toBe(2);
    expect(response.statusCode).toBe(204);
    expect(await countServices()).toBe(0);
    expect(
      (await send(app, "DELETE", `/api/vehicles/${vehicleId}/services/${serviceId}`, cookie))
        .statusCode
    ).toBe(204);
  });

  it("responde 404 vehicleNotFound con el vehículo de otra cuenta", async () => {
    const ana = await seedOwner("ana@mail.com");
    const juan = await seedOwner("juan@mail.com");
    await seedServices(juan.vehicleId, 1);
    const juanService = await firstServiceId(juan.vehicleId);

    const response = await send(
      app,
      "DELETE",
      `/api/vehicles/${juan.vehicleId}/services/${juanService}`,
      ana.cookie
    );

    expect(response.statusCode).toBe(404);
    expect(await countServices()).toBe(1);
  });

  it("hace 2 sentencias con 100 services", async () => {
    const { cookie, vehicleId } = await seedOwner();
    await seedServices(vehicleId, 100);
    const serviceId = await firstServiceId(vehicleId);
    const queries = countQueries();

    await send(app, "DELETE", `/api/vehicles/${vehicleId}/services/${serviceId}`, cookie);

    expect(queries.count()).toBe(2);
  });

  it.each(["abc", "0"])("responde 400 invalidPayload con el serviceId %p", async (id) => {
    const { cookie, vehicleId } = await seedOwner();

    expect(
      (await send(app, "DELETE", `/api/vehicles/${vehicleId}/services/${id}`, cookie)).statusCode
    ).toBe(400);
  });
});

describe("GET /api/vehicles/:vehicleId/services/:serviceId", () => {
  const getRecord = (
    cookie: string,
    vehicleId: number | string,
    serviceId: number | string
  ): Promise<LightMyRequestResponse> =>
    send(app, "GET", `/api/vehicles/${vehicleId}/services/${serviceId}`, cookie);

  it("responde 200 con las cinco claves y los valores guardados", async () => {
    const { cookie, vehicleId } = await seedOwner();
    const created = await send(app, "POST", `/api/vehicles/${vehicleId}/services`, cookie, {
      requestId: randomUUID(),
      ...validData,
    });
    const serviceId = created.json<{ id: number }>().id;

    const response = await getRecord(cookie, vehicleId, serviceId);

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ id: serviceId, ...validData });
    expect(Object.keys(response.json()).toSorted()).toEqual([
      "costCents",
      "date",
      "id",
      "km",
      "workDone",
    ]);
  });

  it("responde 404 vehicleNotFound con el vehículo de otra cuenta", async () => {
    const ana = await seedOwner("ana@mail.com");
    const juan = await seedOwner("juan@mail.com");
    await seedServices(juan.vehicleId, 1);
    const serviceId = await firstServiceId(juan.vehicleId);

    const response = await getRecord(ana.cookie, juan.vehicleId, serviceId);

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "vehicleNotFound" });
  });

  it("responde 404 vehicleNotFound con un vehículo que no existe", async () => {
    const { cookie, vehicleId } = await seedOwner();
    await seedServices(vehicleId, 1);
    const serviceId = await firstServiceId(vehicleId);

    const response = await getRecord(cookie, vehicleId + 1000, serviceId);

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "vehicleNotFound" });
  });

  it("responde 404 serviceNotFound con un service de otro vehículo de la misma cuenta", async () => {
    const { accountId, cookie, vehicleId } = await seedOwner();
    const other = await seedVehicle(accountId, "AC 456 EF");
    await seedServices(other, 1);
    const serviceId = await firstServiceId(other);

    const response = await getRecord(cookie, vehicleId, serviceId);

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "serviceNotFound" });
  });

  it("responde 404 serviceNotFound con un service que no existe", async () => {
    const { cookie, vehicleId } = await seedOwner();
    await seedServices(vehicleId, 1);

    const response = await getRecord(cookie, vehicleId, (await firstServiceId(vehicleId)) + 1000);

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "serviceNotFound" });
  });

  it.each([
    ["abc", "1"],
    ["0", "1"],
    ["9007199254740992", "1"],
    ["1", "abc"],
    ["1", "0"],
    ["1", "9007199254740992"],
  ])(
    "responde 400 invalidPayload con vehicleId %p y serviceId %p",
    async (vehicleId, serviceId) => {
      const { cookie } = await seedOwner();

      const response = await getRecord(cookie, vehicleId, serviceId);

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ code: "invalidPayload" });
    }
  );

  it("hace 2 sentencias con 100 services", async () => {
    const { cookie, vehicleId } = await seedOwner();
    await seedServices(vehicleId, 100);
    const serviceId = await firstServiceId(vehicleId);
    const queries = countQueries();

    const response = await getRecord(cookie, vehicleId, serviceId);

    expect(response.statusCode).toBe(200);
    expect(queries.count()).toBe(2);
  });
});
