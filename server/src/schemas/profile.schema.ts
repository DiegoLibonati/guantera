import { Type } from "typebox";

export const ProfileQuery = Type.Object({}, { additionalProperties: false });

export const ProfileSchema = Type.Object(
  {
    email: Type.String(),
    pendingEmail: Type.Union([Type.String(), Type.Null()]),
  },
  { additionalProperties: false }
);

export const EmailChangeBody = Type.Object(
  {
    email: Type.String({ maxLength: 1024 }),
    password: Type.String({ maxLength: 1024 }),
  },
  { additionalProperties: false }
);

export const PendingEmailResponse = Type.Object(
  { pendingEmail: Type.String() },
  { additionalProperties: false }
);

export const PasswordChangeBody = Type.Object(
  {
    password: Type.String({ maxLength: 1024 }),
    newPassword: Type.String({ maxLength: 1024 }),
  },
  { additionalProperties: false }
);
