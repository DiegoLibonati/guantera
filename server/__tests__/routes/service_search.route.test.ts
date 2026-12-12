import { randomUUID } from "node:crypto";

import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import ServiceRecordDAO from "@/daos/service_record.dao";

import { countQueries, resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { send } from "@tests/__mocks__/inject.mock";
import {
  seedAccountWithSession,
  seedMileage,
  seedServices,
  seedVehicle,
} from "@tests/__mocks__/session.mock";

interface Row {
  date: string;
  km: number;
  workDone: string;
}

interface RecordJson {
  id: number;
  date: string;
  km: number;
  workDone: string;
  costCents: number | null;
}

interface Owner {
  accountId: string;
  cookie: string;
  vehicleId: number;
}

let app: GuanteraApp;
const errorLogs: jest.SpyInstance[] = [];

beforeAll(async () => {
  app = buildApp();
  app.addHook("onRequest", (request, _reply, done) => {
    errorLogs.push(jest.spyOn(request.log, "error"));
    done();
  });
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

beforeEach(async () => {
  errorLogs.length = 0;
  await resetDatabase();
});

const PLATE = "AB 123 CD";

const searchPath = (vehicleId: number | string): string =>
  `/api/vehicles/${vehicleId}/services/search`;

const search = (
  cookie: string,
  vehicleId: number | string,
  body: unknown
): Promise<LightMyRequestResponse> => send(app, "POST", searchPath(vehicleId), cookie, body);

const view = (page: number, query = "", year: number | null = null): unknown => ({
  page,
  query,
  year,
});

const seedOwner = async (email = "ana@mail.com", plate = PLATE): Promise<Owner> => {
  const { accountId, cookie } = await seedAccountWithSession(email);
  return { accountId, cookie, vehicleId: await seedVehicle(accountId, plate) };
};

const insertServices = async (vehicleId: number, rows: readonly Row[]): Promise<number[]> => {
  const result = await runSql<{ id: number }>(
    "INSERT INTO services (vehicle_id, request_id, date, km, work_done) SELECT $1, gen_random_uuid(), t.date, t.km, t.work_done FROM unnest($2::date[], $3::int[], $4::text[]) WITH ORDINALITY AS t (date, km, work_done, position) ORDER BY t.position RETURNING id",
    [
      vehicleId,
      rows.map((row) => row.date),
      rows.map((row) => row.km),
      rows.map((row) => row.workDone),
    ]
  );
  return result.rows.map((row) => row.id).toSorted((a, b) => a - b);
};

const addDays = (iso: string, days: number): string => {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

const workDoneOf = (k: number): string => {
  if (k === 1) return "Cambio de correa de distribución";
  if (k === 2) return "Cambio de batería";
  if (k === 4 || (k >= 10 && k % 2 === 0)) return "Cambio de aceite y filtro";
  return "Rotación de neumáticos";
};

const thirtySevenRows = (plate = PLATE): Row[] =>
  Array.from({ length: 37 }, (_value, index) => {
    const k = index + 1;
    return {
      date: k <= 7 ? addDays("2019-01-15", (k - 1) * 45) : addDays("2020-02-01", (k - 8) * 70),
      km: 10000 * k,
      workDone: `${workDoneOf(k)} ${plate}`,
    };
  });

interface Fixture extends Owner {
  rows: Row[];
  ids: number[];
  recordOf: (k: number) => RecordJson;
}

const seedThirtySeven = async (): Promise<Fixture> => {
  const owner = await seedOwner();
  const rows = thirtySevenRows();
  const ids = await insertServices(owner.vehicleId, rows);
  const recordOf = (k: number): RecordJson => ({
    id: ids[k - 1]!,
    date: rows[k - 1]!.date,
    km: rows[k - 1]!.km,
    workDone: rows[k - 1]!.workDone,
    costCents: null,
  });
  return { ...owner, rows, ids, recordOf };
};

const descending = (from: number, to: number): number[] =>
  Array.from({ length: from - to + 1 }, (_value, index) => from - index);

const ACEITE_KS = [36, 34, 32, 30, 28, 26, 24, 22, 20, 18, 16, 14, 12, 10, 4];

const recordsOf = (response: LightMyRequestResponse): RecordJson[] =>
  response.json<{ records: RecordJson[] }>().records;

const describeArg = (value: unknown): string =>
  value instanceof Error
    ? `${value.name} ${value.message} ${value.stack ?? ""}`
    : JSON.stringify(value, (_key, inner: unknown) =>
        inner instanceof Error ? `${inner.name} ${inner.message} ${inner.stack ?? ""}` : inner
      );

describe("POST /api/vehicles/:vehicleId/services/search", () => {
  it("sin services responde la página vacía", async () => {
    const { cookie, vehicleId } = await seedOwner();

    const response = await search(cookie, vehicleId, view(1));

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: vehicleId,
      plate: PLATE,
      recordCount: 0,
      lastRecord: null,
      currentMileage: null,
      years: [],
      year: null,
      matchCount: 0,
      page: 1,
      pageCount: 1,
      records: [],
    });
  });

  it("trae currentMileage en null sin kilometraje (RN4 de v9)", async () => {
    const { cookie, vehicleId } = await seedThirtySeven();

    const body = (await search(cookie, vehicleId, view(2, "aceite", 2021))).json();

    expect(body.currentMileage).toBeNull();
  });

  it.each([
    ["en la página 1", view(1)],
    ["en la página 4", view(4)],
    ["con búsqueda", view(1, "aceite")],
    ["con año", view(1, "", 2019)],
    ["con búsqueda, año y página", view(2, "rotación", 2021)],
    ["sin resultados", view(1, "nada que ver")],
  ])("trae el kilometraje guardado %s (RN4 de v9)", async (_label, body) => {
    const { cookie, vehicleId } = await seedThirtySeven();
    await seedMileage(vehicleId, 52300, "2026-12-08");

    const response = await search(cookie, vehicleId, body);

    expect(response.statusCode).toBe(200);
    expect(response.json().currentMileage).toEqual({ km: 52300, date: "2026-12-08" });
  });

  it("con 37 services las páginas 1 a 4 traen 10, 10, 10 y 7, del más reciente al más antiguo (RN2, RN3)", async () => {
    const { cookie, vehicleId, recordOf } = await seedThirtySeven();

    const pages = await Promise.all(
      [1, 2, 3, 4].map((page) => search(cookie, vehicleId, view(page)))
    );

    expect(pages.map((response) => response.json<{ page: number }>().page)).toEqual([1, 2, 3, 4]);
    expect(pages.map((response) => response.json<{ pageCount: number }>().pageCount)).toEqual([
      4, 4, 4, 4,
    ]);
    expect(recordsOf(pages[0]!)).toEqual(descending(37, 28).map(recordOf));
    expect(recordsOf(pages[1]!)).toEqual(descending(27, 18).map(recordOf));
    expect(recordsOf(pages[2]!)).toEqual(descending(17, 8).map(recordOf));
    expect(recordsOf(pages[3]!)).toEqual(descending(7, 1).map(recordOf));
  });

  it("el mismo día va primero el de más km, y con los mismos km el de mayor id (RN3)", async () => {
    const { cookie, vehicleId } = await seedOwner();
    const ids = await insertServices(vehicleId, [
      { date: "2026-03-15", km: 45000, workDone: `Primero ${PLATE}` },
      { date: "2026-03-15", km: 45200, workDone: `Segundo ${PLATE}` },
      { date: "2026-03-15", km: 45000, workDone: `Tercero ${PLATE}` },
      { date: "2026-03-14", km: 90000, workDone: `Cuarto ${PLATE}` },
    ]);

    const records = recordsOf(await search(cookie, vehicleId, view(1)));

    expect(records.map((record) => record.id)).toEqual([ids[1], ids[2], ids[0], ids[3]]);
  });

  it("recordCount, lastRecord y years salen de todos los services y no cambian con la búsqueda, el año ni la página (FR-007)", async () => {
    const { cookie, vehicleId, rows } = await seedThirtySeven();
    const expected = {
      recordCount: 37,
      lastRecord: { date: rows[36]!.date, km: rows[36]!.km },
      years: [...new Set(rows.map((row) => Number(row.date.slice(0, 4))))].toSorted(
        (a, b) => b - a
      ),
    };

    const responses = await Promise.all([
      search(cookie, vehicleId, view(1)),
      search(cookie, vehicleId, view(4)),
      search(cookie, vehicleId, view(1, "aceite")),
      search(cookie, vehicleId, view(1, "", 2019)),
      search(cookie, vehicleId, view(2, "correa", 2019)),
    ]);

    expect(expected.years).toEqual([2025, 2024, 2023, 2022, 2021, 2020, 2019]);
    for (const response of responses) {
      expect(response.json()).toMatchObject(expected);
    }
  });

  describe("búsqueda (RN13 de v4)", () => {
    it("con 15 de 37 que dicen aceite responde 15, 2 páginas y el de la página 4 entre los resultados (CA7)", async () => {
      const { cookie, vehicleId, recordOf } = await seedThirtySeven();

      const first = await search(cookie, vehicleId, view(1, "Aceite"));
      const second = await search(cookie, vehicleId, view(2, "Aceite"));

      expect(first.json()).toMatchObject({ matchCount: 15, page: 1, pageCount: 2, year: null });
      expect(recordsOf(first)).toEqual(ACEITE_KS.slice(0, 10).map(recordOf));
      expect(recordsOf(second)).toEqual(ACEITE_KS.slice(10).map(recordOf));
      expect(recordsOf(second)).toContainEqual(recordOf(4));
    });

    it("BATERIA encuentra Cambio de batería", async () => {
      const { cookie, vehicleId, recordOf } = await seedThirtySeven();

      const response = await search(cookie, vehicleId, view(1, "BATERIA"));

      expect(response.json()).toMatchObject({ matchCount: 1, pageCount: 1 });
      expect(recordsOf(response)).toEqual([recordOf(2)]);
    });

    it.each(["filtro aceite", "aceite   filtro", "acei", "  ACEITE  "])(
      "%p encuentra los 15 de aceite",
      async (query) => {
        const { cookie, vehicleId } = await seedThirtySeven();

        const response = await search(cookie, vehicleId, view(1, query));

        expect(response.json()).toMatchObject({ matchCount: 15, pageCount: 2 });
      }
    );

    it("pide todas las palabras", async () => {
      const { cookie, vehicleId } = await seedThirtySeven();

      const response = await search(cookie, vehicleId, view(1, "aceite correa"));

      expect(response.json()).toMatchObject({ matchCount: 0, page: 1, pageCount: 1, records: [] });
    });

    it("solo espacios es sin búsqueda", async () => {
      const { cookie, vehicleId } = await seedThirtySeven();

      const response = await search(cookie, vehicleId, view(1, "   "));

      expect(response.json()).toMatchObject({ recordCount: 37, matchCount: 37, pageCount: 4 });
    });

    it("cano encuentra Caño de escape y pinguino encuentra PINGÜINO", async () => {
      const { cookie, vehicleId } = await seedOwner();
      await insertServices(vehicleId, [
        { date: "2026-01-10", km: 1000, workDone: `Caño de escape ${PLATE}` },
        { date: "2026-01-11", km: 2000, workDone: `Calcomanía PINGÜINO ${PLATE}` },
        { date: "2026-01-12", km: 3000, workDone: `Cambio de aceite ${PLATE}` },
      ]);

      const cano = await search(cookie, vehicleId, view(1, "cano"));
      const pinguino = await search(cookie, vehicleId, view(1, "pinguino"));

      expect(recordsOf(cano).map((record) => record.workDone)).toEqual([`Caño de escape ${PLATE}`]);
      expect(recordsOf(pinguino).map((record) => record.workDone)).toEqual([
        `Calcomanía PINGÜINO ${PLATE}`,
      ]);
    });

    it("50% y _ se buscan como texto, sin comodines", async () => {
      const { cookie, vehicleId } = await seedOwner();
      await insertServices(vehicleId, [
        { date: "2026-01-10", km: 1000, workDone: `Descuento del 50% ${PLATE}` },
        { date: "2026-01-11", km: 2000, workDone: `Cambio de 500 piezas ${PLATE}` },
        { date: "2026-01-12", km: 3000, workDone: `Filtro_de_aire ${PLATE}` },
        { date: "2026-01-13", km: 4000, workDone: `Filtro de aire ${PLATE}` },
      ]);

      const percent = await search(cookie, vehicleId, view(1, "50%"));
      const underscore = await search(cookie, vehicleId, view(1, "_"));

      expect(recordsOf(percent).map((record) => record.workDone)).toEqual([
        `Descuento del 50% ${PLATE}`,
      ]);
      expect(recordsOf(underscore).map((record) => record.workDone)).toEqual([
        `Filtro_de_aire ${PLATE}`,
      ]);
    });
  });

  describe("año (RN14 de v4, research R4)", () => {
    it("2019 trae solo los de 2019 y responde year 2019", async () => {
      const { cookie, vehicleId, recordOf } = await seedThirtySeven();

      const response = await search(cookie, vehicleId, view(1, "", 2019));

      expect(response.json()).toMatchObject({ year: 2019, matchCount: 7, page: 1, pageCount: 1 });
      expect(recordsOf(response)).toEqual(descending(7, 1).map(recordOf));
    });

    it("la búsqueda y el año se aplican juntos", async () => {
      const { cookie, vehicleId, recordOf } = await seedThirtySeven();

      const response = await search(cookie, vehicleId, view(1, "aceite", 2019));

      expect(response.json()).toMatchObject({ year: 2019, matchCount: 1 });
      expect(recordsOf(response)).toEqual([recordOf(4)]);
    });

    it("un año sin services responde year null y la página 1, con la búsqueda aplicada (CL10, CL16)", async () => {
      const { cookie, vehicleId, recordOf } = await seedThirtySeven();

      const plain = await search(cookie, vehicleId, view(1, "", 2017));
      const withSearch = await search(cookie, vehicleId, view(3, "aceite", 2017));

      expect(plain.json()).toMatchObject({ year: null, page: 1, matchCount: 37, pageCount: 4 });
      expect(withSearch.json()).toMatchObject({
        year: null,
        page: 1,
        matchCount: 15,
        pageCount: 2,
      });
      expect(recordsOf(withSearch)).toEqual(ACEITE_KS.slice(0, 10).map(recordOf));
    });
  });

  describe("página que ya no existe (RN6)", () => {
    it.each([
      [5, 4],
      [999999, 4],
    ])("la página %i con 4 páginas responde la %i", async (page, applied) => {
      const { cookie, vehicleId, recordOf } = await seedThirtySeven();

      const response = await search(cookie, vehicleId, view(page));

      expect(response.json()).toMatchObject({ page: applied, pageCount: 4 });
      expect(recordsOf(response)).toEqual(descending(7, 1).map(recordOf));
    });

    it("con aceite y la página 3 responde la 2", async () => {
      const { cookie, vehicleId, recordOf } = await seedThirtySeven();

      const response = await search(cookie, vehicleId, view(3, "aceite"));

      expect(response.json()).toMatchObject({ page: 2, pageCount: 2, matchCount: 15 });
      expect(recordsOf(response)).toEqual(ACEITE_KS.slice(10).map(recordOf));
    });
  });

  describe("después de un cambio (US4, research R7)", () => {
    const addService = (owner: Owner, row: Row): Promise<LightMyRequestResponse> =>
      send(app, "POST", `/api/vehicles/${owner.vehicleId}/services`, owner.cookie, {
        requestId: randomUUID(),
        ...row,
        costCents: null,
      });

    const deleteService = (owner: Owner, id: number): Promise<LightMyRequestResponse> =>
      send(app, "DELETE", `/api/vehicles/${owner.vehicleId}/services/${id}`, owner.cookie);

    it("con 37, después de agregar uno con la fecha de hoy, la página 3 empieza con el que era el último de la página 2 (escenario 2)", async () => {
      const fixture = await seedThirtySeven();
      const before = await search(fixture.cookie, fixture.vehicleId, view(2));
      expect(recordsOf(before).at(-1)).toEqual(fixture.recordOf(18));

      const added = await addService(fixture, {
        date: new Date().toISOString().slice(0, 10),
        km: 400000,
        workDone: "Cambio de pastillas",
      });
      const after = await search(fixture.cookie, fixture.vehicleId, view(3));

      expect(added.statusCode).toBe(201);
      expect(after.json()).toMatchObject({ page: 3, pageCount: 4, recordCount: 38 });
      expect(recordsOf(after)[0]).toEqual(fixture.recordOf(18));
    });

    it("después de eliminar uno de la página 2, el último de la página 2 es el que era el primero de la página 3 (escenario 5)", async () => {
      const fixture = await seedThirtySeven();
      const third = await search(fixture.cookie, fixture.vehicleId, view(3));
      expect(recordsOf(third)[0]).toEqual(fixture.recordOf(17));

      const deleted = await deleteService(fixture, fixture.recordOf(20).id);
      const after = await search(fixture.cookie, fixture.vehicleId, view(2));

      expect(deleted.statusCode).toBe(204);
      expect(after.json()).toMatchObject({ page: 2, pageCount: 4, recordCount: 36 });
      expect(recordsOf(after).at(-1)).toEqual(fixture.recordOf(17));
      expect(recordsOf(after).map((record) => record.id)).not.toContain(fixture.recordOf(20).id);
    });

    it("con 37, pedir la página 1, agregar uno con la fecha de hoy y pedir la página 2: empieza con el que era el último de la página 1 (escenario 5 de US5, CL5)", async () => {
      const fixture = await seedThirtySeven();
      const first = await search(fixture.cookie, fixture.vehicleId, view(1));
      expect(recordsOf(first).at(-1)).toEqual(fixture.recordOf(28));

      await addService(fixture, {
        date: new Date().toISOString().slice(0, 10),
        km: 400000,
        workDone: "Cambio de pastillas",
      });
      const second = await search(fixture.cookie, fixture.vehicleId, view(2));

      expect(recordsOf(second)[0]).toEqual(fixture.recordOf(28));
    });

    it("con 37, eliminar 10 y pedir la página 4 responde la 3, con recordCount 27 y pageCount 3 (escenario 3 de US5, CL4)", async () => {
      const fixture = await seedThirtySeven();
      const deleted = await Promise.all(
        descending(37, 28).map((k) => deleteService(fixture, fixture.recordOf(k).id))
      );

      const response = await search(fixture.cookie, fixture.vehicleId, view(4));

      expect(deleted.map((result) => result.statusCode)).toEqual(Array(10).fill(204));
      expect(response.json()).toMatchObject({
        page: 3,
        pageCount: 3,
        recordCount: 27,
        matchCount: 27,
      });
      expect(recordsOf(response)).toEqual(descending(7, 1).map(fixture.recordOf));
    });

    it("con 31, eliminar el único de la página 4 y pedir la página 4 responde la 3 (escenario 6)", async () => {
      const owner = await seedOwner();
      const rows = thirtySevenRows().slice(0, 31);
      const ids = await insertServices(owner.vehicleId, rows);
      const fourth = await search(owner.cookie, owner.vehicleId, view(4));
      expect(recordsOf(fourth).map((record) => record.id)).toEqual([ids[0]]);

      const deleted = await deleteService(owner, ids[0]!);
      const after = await search(owner.cookie, owner.vehicleId, view(4));

      expect(deleted.statusCode).toBe(204);
      expect(after.json()).toMatchObject({
        page: 3,
        pageCount: 3,
        recordCount: 30,
        matchCount: 30,
      });
      expect(recordsOf(after).map((record) => record.id)).toEqual(
        descending(11, 2).map((k) => ids[k - 1])
      );
    });
  });

  describe("aislamiento", () => {
    it("nunca trae services de otro vehículo de la misma cuenta", async () => {
      const { accountId, cookie, vehicleId } = await seedThirtySeven();
      const other = await seedVehicle(accountId, "AC 456 EF");
      await insertServices(other, thirtySevenRows("AC 456 EF"));

      const pages = await Promise.all(
        [1, 2, 3, 4].map((page) => search(cookie, vehicleId, view(page)))
      );
      const aceite = await search(cookie, vehicleId, view(1, "aceite"));

      const workDones = [...pages, aceite].flatMap(recordsOf).map((record) => record.workDone);
      expect(workDones).toHaveLength(47);
      expect(workDones.every((workDone) => workDone.endsWith(` ${PLATE}`))).toBe(true);
      expect(aceite.json()).toMatchObject({ recordCount: 37, matchCount: 15 });
    });

    it("responde 404 vehicleNotFound con el vehículo de otra cuenta o uno que no existe (CL9)", async () => {
      const ana = await seedOwner("ana@mail.com");
      const juan = await seedOwner("juan@mail.com");
      await seedServices(juan.vehicleId, 3);

      const other = await search(ana.cookie, juan.vehicleId, view(1));
      const missing = await search(ana.cookie, juan.vehicleId + 1000, view(1));

      expect(other.statusCode).toBe(404);
      expect(other.json()).toEqual({ code: "vehicleNotFound" });
      expect(missing.statusCode).toBe(404);
      expect(missing.json()).toEqual({ code: "vehicleNotFound" });
    });
  });

  describe("errores", () => {
    it.each([
      ["page 0", { page: 0, query: "", year: null }],
      ["page -1", { page: -1, query: "", year: null }],
      ["page 1.5", { page: 1.5, query: "", year: null }],
      ["page como texto", { page: "1", query: "", year: null }],
      ["page 1000000", { page: 1000000, query: "", year: null }],
      ["page null", { page: null, query: "", year: null }],
      ["query de 501 caracteres", { page: 1, query: "a".repeat(501), year: null }],
      ["query numérica", { page: 1, query: 5, year: null }],
      ["year 1899", { page: 1, query: "", year: 1899 }],
      ["year 10000", { page: 1, query: "", year: 10000 }],
      ["year como texto", { page: 1, query: "", year: "2020" }],
      ["year 2020.5", { page: 1, query: "", year: 2020.5 }],
      ["sin page", { query: "", year: null }],
      ["sin query", { page: 1, year: null }],
      ["sin year", { page: 1, query: "" }],
      ["un campo de más", { page: 1, query: "", year: null, pageSize: 50 }],
      ["un arreglo", [1, "", null]],
    ])("responde 400 invalidPayload con %s", async (_case, body) => {
      const { cookie, vehicleId } = await seedOwner();

      const response = await search(cookie, vehicleId, body);

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ code: "invalidPayload" });
    });

    it("acepta query de 500 caracteres", async () => {
      const { cookie, vehicleId } = await seedOwner();

      const response = await search(cookie, vehicleId, view(1, "a".repeat(500)));

      expect(response.statusCode).toBe(200);
    });

    it.each(["abc", "0"])("responde 400 invalidPayload con vehicleId %p", async (vehicleId) => {
      const { cookie } = await seedOwner();

      const response = await search(cookie, vehicleId, view(1));

      expect(response.statusCode).toBe(400);
      expect(response.json()).toEqual({ code: "invalidPayload" });
    });

    it("responde 415 unsupportedMediaType sin JSON", async () => {
      const { cookie, vehicleId } = await seedOwner();

      const response = await app.inject({
        method: "POST",
        url: searchPath(vehicleId),
        headers: { cookie, "content-type": "text/plain" },
        payload: "aceite",
      });

      expect(response.statusCode).toBe(415);
      expect(response.json()).toEqual({ code: "unsupportedMediaType" });
    });

    it("responde 403 forbiddenOrigin desde otro origen", async () => {
      const { cookie, vehicleId } = await seedOwner();

      const response = await app.inject({
        method: "POST",
        url: searchPath(vehicleId),
        headers: { cookie, origin: "http://otro.test", "content-type": "application/json" },
        payload: JSON.stringify(view(1)),
      });

      expect(response.statusCode).toBe(403);
      expect(response.json()).toEqual({ code: "forbiddenOrigin" });
    });

    it("sin cookie responde 401 noSession", async () => {
      const { vehicleId } = await seedOwner();

      const response = await send(app, "POST", searchPath(vehicleId), undefined, view(1));

      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual({ code: "noSession" });
    });
  });

  it("responde exactamente las claves de VehicleRecordsPage y de cada service", async () => {
    const { cookie, vehicleId } = await seedThirtySeven();
    await seedMileage(vehicleId, 52300, "2026-12-08");

    const body = (await search(cookie, vehicleId, view(1))).json();

    expect(Object.keys(body).toSorted()).toEqual([
      "currentMileage",
      "id",
      "lastRecord",
      "matchCount",
      "page",
      "pageCount",
      "plate",
      "recordCount",
      "records",
      "year",
      "years",
    ]);
    expect(Object.keys(body.lastRecord).toSorted()).toEqual(["date", "km"]);
    expect(Object.keys(body.currentMileage).toSorted()).toEqual(["date", "km"]);
    expect(Object.keys(body.records[0]).toSorted()).toEqual([
      "costCents",
      "date",
      "id",
      "km",
      "workDone",
    ]);
  });

  describe("sentencias (research R13)", () => {
    const bodies: [string, unknown][] = [
      ["sin búsqueda", view(2)],
      ["con búsqueda", view(1, "service 1")],
      ["con año", view(1, "", 2021)],
    ];

    it.each(
      [0, 10, 11, 1000].flatMap((count) =>
        bodies.map(([label, body]): [number, string, unknown] => [count, label, body])
      )
    )("hace 2 con %i services, %s", async (count, _label, body) => {
      const { cookie, vehicleId } = await seedOwner();
      await seedServices(vehicleId, count);
      await seedMileage(vehicleId, 52300, "2026-12-08");
      const queries = countQueries();

      const response = await search(cookie, vehicleId, body);

      expect(response.statusCode).toBe(200);
      expect(response.json().currentMileage).toEqual({ km: 52300, date: "2026-12-08" });
      expect(queries.count()).toBe(2);
    });
  });

  describe("lo que se busca no queda en ningún registro (FR-015, research R12)", () => {
    it("ante un error interno, ni el registro ni activity_log tienen el texto buscado", async () => {
      const { cookie, vehicleId } = await seedThirtySeven();
      jest.spyOn(ServiceRecordDAO, "search").mockRejectedValueOnce(new Error("boom"));

      const response = await search(cookie, vehicleId, view(1, "zzprivado"));

      expect(response.statusCode).toBe(500);
      expect(response.json()).toEqual({ code: "internal" });
      const logged = errorLogs.flatMap((spy) => spy.mock.calls as unknown[][]);
      expect(logged.length).toBeGreaterThan(0);
      expect(logged.flat().map(describeArg).join(" ")).not.toContain("zzprivado");
      const activity = await runSql<{ event: string }>("SELECT * FROM activity_log");
      expect(activity.rows.map((row) => row.event)).toEqual(["error"]);
      expect(JSON.stringify(activity.rows)).not.toContain("zzprivado");
    });

    it("una búsqueda que sale bien no escribe en activity_log", async () => {
      const { cookie, vehicleId } = await seedThirtySeven();

      const response = await search(cookie, vehicleId, view(1, "zzprivado"));

      expect(response.statusCode).toBe(200);
      const activity = await runSql("SELECT * FROM activity_log");
      expect(activity.rows).toEqual([]);
    });
  });
});
