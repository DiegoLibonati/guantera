import type { ParseResult } from "@/types/app";

import { EMAIL_MAX_LENGTH } from "@/constants/vars";

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const validateEmail = (raw: string): ParseResult<string> => {
  const value = raw.trim().toLowerCase();
  if (value === "") return { ok: false, error: "emailRequired" };
  if (value.length > EMAIL_MAX_LENGTH || !EMAIL_SHAPE.test(value)) {
    return { ok: false, error: "emailInvalid" };
  }
  return { ok: true, value };
};
