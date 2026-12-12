import { randomUUID } from "node:crypto";

import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import {
  seedAccountWithSession,
  seedMileage,
  seedServices,
  seedVehicle,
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

describe("kilometraje actual (RN3 de v9)", () => {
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

  const seedService = async (vehicleId: number, km: number, date: string): Promise<number> => {
    const result = await runSql<{ id: number }>(
      "INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents) VALUES ($1, gen_random_uuid(), $2, $3, 'Service de prueba', 100) RETURNING id",
      [vehicleId, date, km]
    );
    return result.rows[0]!.id;
  };

  const addService = (
    { cookie, vehicleId }: Owner,
    km: number,
    date: string,
    requestId: string = randomUUID()
  ): Promise<LightMyRequestResponse> =>
    send(app, "POST", `/api/vehicles/${vehicleId}/services`, cookie, {
      requestId,
      date,
      km,
      workDone: "Cambio de aceite",
      costCents: null,
    });

  const editService = (
    { cookie, vehicleId }: Owner,
    serviceId: number,
    data: Record<string, unknown>
  ): Promise<LightMyRequestResponse> =>
    send(app, "PUT", `/api/vehicles/${vehicleId}/services/${serviceId}`, cookie, data);

  const SERVICE_55000 = {
    date: "2026-11-20",
    km: 55000,
    workDone: "Service de prueba",
    costCents: 100,
  };

  describe("al agregar", () => {
    it("con 52.300 del 2026-12-01, uno de 55.000 del 2026-11-20 lo deja en 55.000 con la fecha del service (CA8, CL2)", async () => {
      const owner = await seedOwner();
      await seedMileage(owner.vehicleId, 52300, "2026-12-01");

      const response = await addService(owner, 55000, "2026-11-20");

      expect(response.statusCode).toBe(201);
      expect(await storedMileage(owner.vehicleId)).toEqual({ km: 55000, date: "2026-11-20" });
    });

    it.each([
      ["uno de 45.000 no cambia nada, ni la fecha (CA9)", 45000],
      ["uno de 52.300 tampoco (CL12)", 52300],
    ])("con 52.300, %s", async (_case, km) => {
      const owner = await seedOwner();
      await seedMileage(owner.vehicleId, 52300, "2026-12-01");

      const response = await addService(owner, km, "2026-11-20");

      expect(response.statusCode).toBe(201);
      expect(await storedMileage(owner.vehicleId)).toEqual({ km: 52300, date: "2026-12-01" });
    });

    it.each([
      ["el primero, de 30.000 del 2026-11-05, lo deja en 30.000 con su fecha (CA11)", 30000],
      ["uno de 0 km lo deja en 0, con su fecha (CL17)", 0],
    ])("sin kilometraje, %s", async (_case, km) => {
      const owner = await seedOwner();

      const response = await addService(owner, km, "2026-11-05");

      expect(response.statusCode).toBe(201);
      expect(await storedMileage(owner.vehicleId)).toEqual({ km, date: "2026-11-05" });
    });

    it("el reintento con el mismo requestId no vuelve a subirlo después de bajarlo a mano", async () => {
      const owner = await seedOwner();
      const requestId = randomUUID();
      const first = await addService(owner, 55000, "2026-11-20", requestId);
      expect(await storedMileage(owner.vehicleId)).toEqual({ km: 55000, date: "2026-11-20" });
      await seedMileage(owner.vehicleId, 40000, "2026-12-05");

      const again = await addService(owner, 55000, "2026-11-20", requestId);

      expect(again.statusCode).toBe(200);
      expect(again.json().id).toBe(first.json().id);
      expect(await storedMileage(owner.vehicleId)).toEqual({ km: 40000, date: "2026-12-05" });
    });

    it("con el vehículo de otra cuenta responde 404 vehicleNotFound y no cambia el kilometraje de ninguno", async () => {
      const ana = await seedOwner("ana@mail.com");
      const juan = await seedOwner("juan@mail.com");
      await seedMileage(ana.vehicleId, 10000, "2026-11-01");
      await seedMileage(juan.vehicleId, 20000, "2026-11-02");

      const response = await addService({ ...ana, vehicleId: juan.vehicleId }, 90000, "2026-11-20");

      expect(response.statusCode).toBe(404);
      expect(response.json()).toEqual({ code: "vehicleNotFound" });
      expect(await storedMileage(ana.vehicleId)).toEqual({ km: 10000, date: "2026-11-01" });
      expect(await storedMileage(juan.vehicleId)).toEqual({ km: 20000, date: "2026-11-02" });
    });
  });

  describe("al editar", () => {
    it.each([
      ["solo Qué se hizo", { workDone: "Cambio de correa" }],
      ["solo la fecha", { date: "2026-11-25" }],
      ["solo el costo", { costCents: 999900 }],
    ])(
      "con 40.000 a mano y un service de 55.000, cambiar %s deja 40.000 (escenario 5 de la US2)",
      async (_case, change) => {
        const owner = await seedOwner();
        const serviceId = await seedService(owner.vehicleId, 55000, "2026-11-20");
        await seedMileage(owner.vehicleId, 40000, "2026-12-05");

        const response = await editService(owner, serviceId, { ...SERVICE_55000, ...change });

        expect(response.statusCode).toBe(200);
        expect(await storedMileage(owner.vehicleId)).toEqual({ km: 40000, date: "2026-12-05" });
      }
    );

    it("con 40.000 a mano, pasar el service de 55.000 a 55.100 lo deja en 55.100 con la fecha que queda en el service (CL3)", async () => {
      const owner = await seedOwner();
      const serviceId = await seedService(owner.vehicleId, 55000, "2026-11-20");
      await seedMileage(owner.vehicleId, 40000, "2026-12-05");

      const response = await editService(owner, serviceId, {
        ...SERVICE_55000,
        km: 55100,
        date: "2026-11-22",
      });

      expect(response.statusCode).toBe(200);
      expect(await storedMileage(owner.vehicleId)).toEqual({ km: 55100, date: "2026-11-22" });
    });

    it.each([
      ["cambiarle solo la fecha deja la fecha vieja (CL9)", { date: "2026-11-28" }],
      ["bajarle los kilómetros a 50.000 no lo baja (CL4)", { km: 50000 }],
    ])("con 55.000 del service que lo subió, %s", async (_case, change) => {
      const owner = await seedOwner();
      const created = await addService(owner, 55000, "2026-11-20");
      const serviceId = created.json().id as number;
      expect(await storedMileage(owner.vehicleId)).toEqual({ km: 55000, date: "2026-11-20" });

      const response = await editService(owner, serviceId, {
        date: "2026-11-20",
        km: 55000,
        workDone: "Cambio de aceite",
        costCents: null,
        ...change,
      });

      expect(response.statusCode).toBe(200);
      expect(await storedMileage(owner.vehicleId)).toEqual({ km: 55000, date: "2026-11-20" });
    });

    it.each([
      ["igual", 60000],
      ["menor", 58000],
    ])(
      "cambiar los kilómetros de un service a un valor %s que el actual no cambia nada",
      async (_case, km) => {
        const owner = await seedOwner();
        const serviceId = await seedService(owner.vehicleId, 55000, "2026-11-20");
        await seedMileage(owner.vehicleId, 60000, "2026-12-05");

        const response = await editService(owner, serviceId, { ...SERVICE_55000, km });

        expect(response.statusCode).toBe(200);
        expect(await storedMileage(owner.vehicleId)).toEqual({ km: 60000, date: "2026-12-05" });
      }
    );

    it("con un service de otro vehículo o que no existe responde 404 serviceNotFound y no cambia el kilometraje", async () => {
      const ana = await seedOwner("ana@mail.com");
      const juan = await seedOwner("juan@mail.com");
      const juanService = await seedService(juan.vehicleId, 55000, "2026-11-20");
      await seedMileage(ana.vehicleId, 10000, "2026-11-01");
      await seedMileage(juan.vehicleId, 55000, "2026-11-20");
      const higher = { ...SERVICE_55000, km: 90000 };

      const other = await editService(ana, juanService, higher);
      const missing = await editService(ana, 999999, higher);

      for (const response of [other, missing]) {
        expect(response.statusCode).toBe(404);
        expect(response.json()).toEqual({ code: "serviceNotFound" });
      }
      expect(await storedMileage(ana.vehicleId)).toEqual({ km: 10000, date: "2026-11-01" });
      expect(await storedMileage(juan.vehicleId)).toEqual({ km: 55000, date: "2026-11-20" });
    });
  });

  it("eliminar el service que lo subió lo deja como estaba, con su fecha (CA10)", async () => {
    const owner = await seedOwner();
    const created = await addService(owner, 55000, "2026-11-20");

    const response = await send(
      app,
      "DELETE",
      `/api/vehicles/${owner.vehicleId}/services/${created.json().id}`,
      owner.cookie
    );

    expect(response.statusCode).toBe(204);
    expect(await storedMileage(owner.vehicleId)).toEqual({ km: 55000, date: "2026-11-20" });
  });

  describe("sentencias", () => {
    it("el alta que sube el kilometraje hace 2 sentencias", async () => {
      const owner = await seedOwner();
      await seedMileage(owner.vehicleId, 52300, "2026-12-01");
      const queries = countQueries();

      const response = await addService(owner, 55000, "2026-11-20");

      expect(response.statusCode).toBe(201);
      expect(queries.count()).toBe(2);
      expect(await storedMileage(owner.vehicleId)).toEqual({ km: 55000, date: "2026-11-20" });
    });

    it("la edición que sube el kilometraje hace 2 sentencias", async () => {
      const owner = await seedOwner();
      const serviceId = await seedService(owner.vehicleId, 55000, "2026-11-20");
      await seedMileage(owner.vehicleId, 40000, "2026-12-05");
      const queries = countQueries();

      const response = await editService(owner, serviceId, { ...SERVICE_55000, km: 56000 });

      expect(response.statusCode).toBe(200);
      expect(queries.count()).toBe(2);
      expect(await storedMileage(owner.vehicleId)).toEqual({ km: 56000, date: "2026-11-20" });
    });
  });
});
