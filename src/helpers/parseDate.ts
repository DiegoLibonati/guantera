import type { ParseResult } from "@/types/app";

import { MIN_DATE_ISO } from "@/constants/vars";

const DATE_FORMAT = /^(\d{2})\/(\d{2})\/(\d{4})$/;

const isLeapYear = (year: number): boolean =>
  (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

const daysInMonth = (year: number, month: number): number => {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
};

export const parseDate = (raw: string, todayIso: string): ParseResult<string> => {
  const value = raw.trim();
  if (value === "") return { ok: false, error: "dateRequired" };
  const match = DATE_FORMAT.exec(value);
  if (!match) return { ok: false, error: "dateInvalid" };
  const [, dayText = "", monthText = "", yearText = ""] = match;
  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const iso = `${yearText}-${monthText}-${dayText}`;
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month) || iso < MIN_DATE_ISO) {
    return { ok: false, error: "dateInvalid" };
  }
  if (iso > todayIso) return { ok: false, error: "dateFuture" };
  return { ok: true, value: iso };
};
