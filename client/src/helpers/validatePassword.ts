import type { ParseResult } from "@/types/app";

import { PASSWORD_MAX_GRAPHEMES, PASSWORD_MIN_GRAPHEMES } from "@/constants/vars";

const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export const validatePassword = (raw: string, mode: "new" | "current"): ParseResult<string> => {
  const value = raw.normalize("NFC");
  if (value === "") return { ok: false, error: "passwordRequired" };
  if (mode === "current") return { ok: true, value };
  const graphemes = Array.from(segmenter.segment(value)).length;
  if (graphemes < PASSWORD_MIN_GRAPHEMES) return { ok: false, error: "passwordTooShort" };
  if (graphemes > PASSWORD_MAX_GRAPHEMES) return { ok: false, error: "passwordTooLong" };
  return { ok: true, value };
};
