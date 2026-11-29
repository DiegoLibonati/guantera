import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import Db, { DbUnavailableError } from "@/configs/db.config";

import { countQueries } from "@tests/__mocks__/db.mock";

let app: GuanteraApp;

beforeAll(async () => {
  app = buildApp();
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

describe("GET /api/health", () => {
  it("responde 200 sin sesión con 1 sentencia", async () => {
    const queries = countQueries();

    const response = await app.inject({ method: "GET", url: "/api/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
    expect(queries.count()).toBe(1);
  });

  it("responde 503 unavailable si la base no responde", async () => {
    jest.spyOn(Db, "query").mockRejectedValueOnce(new DbUnavailableError("x"));

    const response = await app.inject({ method: "GET", url: "/api/health" });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ code: "unavailable" });
  });
});
