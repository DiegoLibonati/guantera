import type { FieldResult } from "@/types/app";

import { EMAIL_MAX_LENGTH } from "@/constants/vars.constant";

const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = (raw: string): string => raw.trim().toLowerCase();

const validateEmail = (raw: string): FieldResult<string> => {
  const value = normalizeEmail(raw);
  if (value === "") return { ok: false, code: "emailRequired" };
  if (value.length > EMAIL_MAX_LENGTH || !EMAIL_SHAPE.test(value)) {
    return { ok: false, code: "emailInvalid" };
  }
  return { ok: true, value };
};

export const emailHelper = { normalizeEmail, validateEmail };
