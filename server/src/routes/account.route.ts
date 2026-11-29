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

export default function accountRoutes(app: GuanteraApp, _options: unknown, done: () => void): void {
  app.post(
    "/accounts",
    { schema: { body: CredentialsBody, response: { 201: EmailResponse } } },
    AccountController.createAccount
  );
  app.post(
    "/accounts/confirmation-emails",
    { schema: { body: EmailBody, response: { 202: EmailResponse } } },
    AccountController.resendConfirmation
  );
  app.post(
    "/accounts/confirmations",
    { schema: { body: TokenBody, response: { 200: EmailResponse } } },
    AccountController.confirmEmail
  );
  app.post<{ Body: Static<typeof PasswordBody> }>(
    "/me/deletion",
    { onRequest: [app.requireSession], schema: { body: PasswordBody } },
    AccountController.deleteAccount
  );
  done();
}
