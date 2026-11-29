import type { GuanteraApp } from "@/types/server";

import MeController from "@/controllers/me.controller";

import { MeSchema } from "@/schemas/me.schema";

export default function meRoutes(app: GuanteraApp, _options: unknown, done: () => void): void {
  app.get(
    "/me",
    { onRequest: [app.requireSession], schema: { response: { 200: MeSchema } } },
    MeController.getMe
  );
  done();
}
