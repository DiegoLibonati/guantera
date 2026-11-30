import type { Static } from "typebox";
import type { GuanteraApp } from "@/types/server";

import AccountController from "@/controllers/account.controller";

import {
  CredentialsBody,
  EmailBody,
  EmailResponse,
  PasswordBody,
  TokenBody,
} from "@/schemas/account.schema";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

export default function accountRoutes(app: GuanteraApp, _options: unknown, done: () => void): void {
  app.post(
    "/accounts",
    { schema: { body: CredentialsBody, response: { [SUCCESS_STATUS.created]: EmailResponse } } },
    AccountController.createAccount
  );
  app.post(
    "/accounts/confirmation-emails",
    { schema: { body: EmailBody, response: { [SUCCESS_STATUS.accepted]: EmailResponse } } },
    AccountController.resendConfirmation
  );
  app.post(
    "/accounts/confirmations",
    { schema: { body: TokenBody, response: { [SUCCESS_STATUS.ok]: EmailResponse } } },
    AccountController.confirmEmail
  );
  app.post<{ Body: Static<typeof PasswordBody> }>(
    "/me/deletion",
    { onRequest: [app.requireSession], schema: { body: PasswordBody } },
    AccountController.deleteAccount
  );
  done();
}
