import { Type } from "typebox";

import type { GuanteraApp } from "@/types/server";

import HealthController from "@/controllers/health.controller";

const HealthSchema = Type.Object({ status: Type.Literal("ok") });

export default function healthRoutes(app: GuanteraApp, _options: unknown, done: () => void): void {
  app.get("/health", { schema: { response: { 200: HealthSchema } } }, HealthController.check);
  done();
}
