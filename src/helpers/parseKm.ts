import type { ParseResult } from "@/types/app";

import { KM_MAX } from "@/constants/vars";

const KM_FORMAT = /^(\d+|\d{1,3}(\.\d{3})+)$/;

export const parseKm = (raw: string): ParseResult<number> => {
  const value = raw.trim();
  if (value === "") return { ok: false, error: "kmRequired" };
  if (!KM_FORMAT.test(value)) return { ok: false, error: "kmInvalid" };
  const km = Number(value.replace(/\./g, ""));
  if (km > KM_MAX) return { ok: false, error: "kmTooHigh" };
  return { ok: true, value: km };
};
