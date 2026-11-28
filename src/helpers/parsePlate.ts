import type { ParseResult } from "@/types/app";

const ALLOWED_CHARACTERS = /^[A-Za-z0-9 -]+$/;

const PLATE_FORMATS = [
  /^[A-Z]{2}[0-9]{3}[A-Z]{2}$/,
  /^[A-Z]{3}[0-9]{3}$/,
  /^[A-Z][0-9]{3}[A-Z]{3}$/,
  /^[0-9]{3}[A-Z]{3}$/,
];

export const parsePlate = (raw: string): ParseResult<string> => {
  const value = raw.trim();
  if (value === "" || !ALLOWED_CHARACTERS.test(value)) {
    return { ok: false, error: "plateInvalid" };
  }
  const compact = value.replace(/[ -]/g, "").toUpperCase();
  if (!PLATE_FORMATS.some((format) => format.test(compact))) {
    return { ok: false, error: "plateInvalid" };
  }
  return { ok: true, value: compact.replace(/([A-Z])(?=[0-9])|([0-9])(?=[A-Z])/g, "$1$2 ") };
};
