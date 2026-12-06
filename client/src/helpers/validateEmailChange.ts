import type { EmailChangeErrors, EmailChangeResult, ParseResult } from "@/types/app";

import { validateEmail } from "@/helpers/validateEmail";
import { validatePassword } from "@/helpers/validatePassword";

const validateNewEmail = (raw: string, currentEmail: string): ParseResult<string> => {
  const email = validateEmail(raw);
  if (email.ok && email.value === currentEmail) return { ok: false, error: "emailUnchanged" };
  return email;
};

export const validateEmailChange = (
  rawEmail: string,
  rawPassword: string,
  currentEmail: string
): EmailChangeResult => {
  const email = validateNewEmail(rawEmail, currentEmail);
  const password = validatePassword(rawPassword, "current");

  if (email.ok && password.ok) {
    return { ok: true, value: { email: email.value, password: password.value } };
  }

  const errors: EmailChangeErrors = {};
  if (!email.ok) errors.email = email.error;
  if (!password.ok) errors.password = password.error;
  return { ok: false, errors };
};
