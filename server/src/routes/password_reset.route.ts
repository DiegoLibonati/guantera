import type { GuanteraApp } from "@/types/server";

import PasswordResetController from "@/controllers/password_reset.controller";

import { EmailBody, NewPasswordBody, TokenBody } from "@/schemas/password_reset.schema";

export default function passwordResetRoutes(
  app: GuanteraApp,
  _options: unknown,
  done: () => void
): void {
  app.post(
    "/password-resets/emails",
    { schema: { body: EmailBody } },
    PasswordResetController.requestLink
  );
  app.post(
    "/password-resets/checks",
    { schema: { body: TokenBody } },
    PasswordResetController.checkLink
  );
  app.post(
    "/password-resets",
    { schema: { body: NewPasswordBody } },
    PasswordResetController.resetPassword
  );
  done();
}
