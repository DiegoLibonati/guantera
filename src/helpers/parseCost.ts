import type { ParseResult } from "@/types/app";

import { COST_MAX_CENTS } from "@/constants/vars";

const COST_FORMAT = /^\$?\s*(\d+|\d{1,3}(?:\.\d{3})+)(?:[.,](\d{1,2}))?$/;

export const parseCost = (raw: string): ParseResult<number | null> => {
  const value = raw.trim();
  if (value === "") return { ok: true, value: null };
  const match = COST_FORMAT.exec(value);
  if (!match) return { ok: false, error: "costInvalid" };
  const [, integerText = "", decimalsText = ""] = match;
  const integer = Number(integerText.replace(/\./g, ""));
  const decimals = Number(decimalsText.padEnd(2, "0"));
  const cents = integer * 100 + decimals;
  if (cents > COST_MAX_CENTS) return { ok: false, error: "costTooHigh" };
  return { ok: true, value: cents };
};
