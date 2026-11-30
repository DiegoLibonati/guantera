import type { FieldResult } from "@/types/app";

import { FIELD_CODES } from "@/constants/codes.constant";
import { PASSWORD_MAX_GRAPHEMES, PASSWORD_MIN_GRAPHEMES } from "@/constants/vars.constant";

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

const normalizePassword = (raw: string): string => raw.normalize("NFC");

const countGraphemes = (value: string): number => Array.from(segmenter.segment(value)).length;

const validateNewPassword = (raw: string): FieldResult<string> => {
  const value = normalizePassword(raw);
  if (value === "") return { ok: false, code: FIELD_CODES.passwordRequired };
  const graphemes = countGraphemes(value);
  if (graphemes < PASSWORD_MIN_GRAPHEMES) return { ok: false, code: FIELD_CODES.passwordTooShort };
  if (graphemes > PASSWORD_MAX_GRAPHEMES) return { ok: false, code: FIELD_CODES.passwordTooLong };
  return { ok: true, value };
};

const validateCurrentPassword = (raw: string): FieldResult<string> => {
  const value = normalizePassword(raw);
  if (value === "") return { ok: false, code: FIELD_CODES.passwordRequired };
  return { ok: true, value };
};

export const passwordHelper = {
  normalizePassword,
  countGraphemes,
  validateNewPassword,
  validateCurrentPassword,
};
