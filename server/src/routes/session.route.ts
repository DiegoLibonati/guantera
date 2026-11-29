import type { GuanteraApp } from "@/types/server";

import SessionController from "@/controllers/session.controller";

import { CredentialsBody, EmailResponse } from "@/schemas/session.schema";

export default function sessionRoutes(app: GuanteraApp, _options: unknown, done: () => void): void {
  app.post(
    "/sessions",
    { schema: { body: CredentialsBody, response: { 200: EmailResponse } } },
    SessionController.login
  );
  app.delete("/sessions/current", SessionController.logout);
  done();
}
