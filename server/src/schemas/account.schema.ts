import { Type } from "typebox";

export const CredentialsBody = Type.Object(
  {
    email: Type.String({ maxLength: 1024 }),
    password: Type.String({ maxLength: 1024 }),
  },
  { additionalProperties: false }
);

export const EmailBody = Type.Object(
  { email: Type.String({ maxLength: 1024 }) },
  { additionalProperties: false }
);

export const TokenBody = Type.Object(
  { token: Type.String({ pattern: "^[A-Za-z0-9_-]{43}$" }) },
  { additionalProperties: false }
);

export const NewPasswordBody = Type.Object(
  {
    token: Type.String({ pattern: "^[A-Za-z0-9_-]{43}$" }),
    password: Type.String({ maxLength: 1024 }),
  },
  { additionalProperties: false }
);

export const PasswordBody = Type.Object(
  { password: Type.String({ maxLength: 1024 }) },
  { additionalProperties: false }
);

export const EmailResponse = Type.Object({ email: Type.String() });
