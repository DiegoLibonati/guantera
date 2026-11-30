import type { GuanteraApp } from "@/types/server";

import MeController from "@/controllers/me.controller";

import { MeSchema } from "@/schemas/me.schema";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

export default function meRoutes(app: GuanteraApp, _options: unknown, done: () => void): void {
  app.get(
    "/me",
    { onRequest: [app.requireSession], schema: { response: { [SUCCESS_STATUS.ok]: MeSchema } } },
    MeController.getMe
  );
  done();
}
