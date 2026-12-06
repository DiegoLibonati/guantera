import type { ParseResult, PasswordChangeErrors, PasswordChangeResult } from "@/types/app";

import { validatePassword } from "@/helpers/validatePassword";

const validateNewPassword = (
  current: ParseResult<string>,
  rawNewPassword: string
): ParseResult<string> => {
  if (current.ok && rawNewPassword.normalize("NFC") === current.value) {
    return { ok: false, error: "passwordUnchanged" };
  }
  return validatePassword(rawNewPassword, "new");
};

export const validatePasswordChange = (
  rawPassword: string,
  rawNewPassword: string
): PasswordChangeResult => {
  const password = validatePassword(rawPassword, "current");
  const newPassword = validateNewPassword(password, rawNewPassword);

  if (password.ok && newPassword.ok) {
    return { ok: true, value: { password: password.value, newPassword: newPassword.value } };
  }

  const errors: PasswordChangeErrors = {};
  if (!password.ok) errors.password = password.error;
  if (!newPassword.ok) errors.newPassword = newPassword.error;
  return { ok: false, errors };
};
