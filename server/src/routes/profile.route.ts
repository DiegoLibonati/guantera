import type { Static } from "typebox";
import type { GuanteraApp } from "@/types/server";

import ProfileController from "@/controllers/profile.controller";

import { EmailResponse, TokenBody } from "@/schemas/account.schema";
import {
  EmailChangeBody,
  PasswordChangeBody,
  PendingEmailResponse,
  ProfileQuery,
  ProfileSchema,
} from "@/schemas/profile.schema";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

export default function profileRoutes(app: GuanteraApp, _options: unknown, done: () => void): void {
  app.get<{ Querystring: Static<typeof ProfileQuery> }>(
    "/me/profile",
    {
      onRequest: [app.requireSession],
      schema: { querystring: ProfileQuery, response: { [SUCCESS_STATUS.ok]: ProfileSchema } },
    },
    ProfileController.getProfile
  );
  app.post<{ Body: Static<typeof EmailChangeBody> }>(
    "/me/email-changes",
    {
      onRequest: [app.requireSession],
      schema: {
        body: EmailChangeBody,
        response: { [SUCCESS_STATUS.accepted]: PendingEmailResponse },
      },
    },
    ProfileController.requestEmailChange
  );
  app.post<{ Body: Static<typeof TokenBody> }>(
    "/email-changes/confirmations",
    { schema: { body: TokenBody, response: { [SUCCESS_STATUS.ok]: EmailResponse } } },
    ProfileController.confirmEmailChange
  );
  app.put<{ Body: Static<typeof PasswordChangeBody> }>(
    "/me/password",
    { onRequest: [app.requireSession], schema: { body: PasswordChangeBody } },
    ProfileController.changePassword
  );
  done();
}
