import { Type } from "typebox";

import type { GuanteraApp } from "@/types/server";

import { buildApp } from "@/app";

import { DbUnavailableError } from "@/configs/db.config";

const EchoBody = Type.Object({ value: Type.Integer() }, { additionalProperties: false });

export const buildTestApp = async (): Promise<GuanteraApp> => {
  const app = buildApp();
  app.post("/api/test/echo", { schema: { body: EchoBody } }, (request) =>
    Promise.resolve({ value: request.body.value })
  );
  app.get("/api/test/me", { onRequest: [app.requireSession] }, (request) =>
    Promise.resolve({ accountId: request.account?.id })
  );
  app.post(
    "/api/test/me",
    { onRequest: [app.requireSession], schema: { body: EchoBody } },
    (request) => Promise.resolve({ accountId: request.account?.id })
  );
  app.get("/api/test/boom", () => Promise.reject(new Error("boom")));
  app.get("/api/test/db-down", () => Promise.reject(new DbUnavailableError("x")));
  app.post("/api/test/cookie", (_request, reply) => {
    reply.setSessionCookie("abc");
    return Promise.resolve({ ok: true });
  });
  await app.ready();
  return app;
};
