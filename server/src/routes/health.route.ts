import { Type } from "typebox";

import type { GuanteraApp } from "@/types/server";

import HealthController from "@/controllers/health.controller";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

const HealthSchema = Type.Object({ status: Type.Literal("ok") });

export default function healthRoutes(app: GuanteraApp, _options: unknown, done: () => void): void {
  app.get(
    "/health",
    { schema: { response: { [SUCCESS_STATUS.ok]: HealthSchema } } },
    HealthController.check
  );
  done();
}
