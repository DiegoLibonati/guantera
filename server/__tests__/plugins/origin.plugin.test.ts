import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

import { buildTestApp } from "@tests/__mocks__/app.mock";

let app: GuanteraApp;

beforeAll(async () => {
  app = await buildTestApp();
});

afterAll(async () => {
  await app.close();
});

const post = (headers: Record<string, string>): Promise<LightMyRequestResponse> =>
  app.inject({
    method: "POST",
    url: "/api/test/echo",
    headers: { "content-type": "application/json", ...headers },
    payload: JSON.stringify({ value: 1 }),
  });

describe("origin check", () => {
  it("rechaza una escritura desde otro origen", async () => {
    const response = await post({ origin: "http://otro.test" });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toEqual({ code: "forbiddenOrigin" });
  });

  it("deja pasar una escritura desde APP_URL", async () => {
    expect((await post({ origin: "http://localhost:3000" })).statusCode).toBe(200);
  });

  it("deja pasar una escritura sin Origin", async () => {
    expect((await post({})).statusCode).toBe(200);
  });

  it("deja pasar una lectura desde otro origen", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/api/nada",
      headers: { origin: "http://otro.test" },
    });

    expect(response.statusCode).toBe(404);
  });
});
