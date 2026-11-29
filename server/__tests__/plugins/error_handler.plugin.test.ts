import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildTestApp } from "@tests/__mocks__/app.mock";
import { resetDatabase, runSql } from "@tests/__mocks__/db.mock";

let app: GuanteraApp;

const echo = (payload: string, contentType = "application/json"): Promise<LightMyRequestResponse> =>
  app.inject({
    method: "POST",
    url: "/api/test/echo",
    headers: { "content-type": contentType },
    payload,
  });

beforeAll(async () => {
  app = await buildTestApp();
});

afterAll(async () => {
  await app.close();
});

beforeEach(resetDatabase);

describe("error handler", () => {
  it("responde 415 a un cuerpo que no es JSON", async () => {
    const response = await echo("hola", "text/plain");

    expect(response.statusCode).toBe(415);
    expect(response.json()).toEqual({ code: "unsupportedMediaType" });
  });

  it.each([
    ["un campo de más", JSON.stringify({ value: 1, extra: true })],
    ["un texto en lugar de un número", JSON.stringify({ value: "1" })],
    ["un número con decimales", JSON.stringify({ value: 1.5 })],
    ["un JSON mal formado", "{ value: 1"],
    ["un cuerpo vacío", ""],
    ["un cuerpo de 16.385 bytes", JSON.stringify({ value: 1, pad: "x".repeat(16_385) })],
  ])("responde 400 invalidPayload con %s", async (_case, payload) => {
    const response = await echo(payload);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ code: "invalidPayload" });
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it("acepta un cuerpo válido con Cache-Control: no-store", async () => {
    const response = await echo(JSON.stringify({ value: 7 }));

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ value: 7 });
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it("responde 404 notFound a una ruta que no existe", async () => {
    const response = await app.inject({ method: "GET", url: "/api/nada" });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ code: "notFound" });
    expect(response.headers["cache-control"]).toBe("no-store");
  });

  it("responde 500 internal a un error inesperado y lo registra", async () => {
    const response = await app.inject({ method: "GET", url: "/api/test/boom" });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({ code: "internal" });
    const log = await runSql<{ event: string; email: string | null }>(
      "SELECT event, email FROM activity_log"
    );
    expect(log.rows).toEqual([{ event: "error", email: null }]);
  });

  it("registra la IP del cliente que agregó el proxy, sin creer las de más atrás", async () => {
    await app.inject({
      method: "GET",
      url: "/api/test/boom",
      headers: { "x-forwarded-for": "198.51.100.1, 203.0.113.7" },
    });

    const log = await runSql<{ ip: string }>("SELECT host(ip) AS ip FROM activity_log");
    expect(log.rows).toEqual([{ ip: "203.0.113.7" }]);
  });

  it("responde 503 unavailable con Retry-After si la base no responde", async () => {
    const response = await app.inject({ method: "GET", url: "/api/test/db-down" });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({ code: "unavailable" });
    expect(response.headers["retry-after"]).toBe("10");
  });
});
