import { MIN_DATE_ISO } from "@/constants/vars.constant";

const DATE_SHAPE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

const toIsoDate = (date: Date): string => date.toISOString().slice(0, 10);

const isValidServiceDate = (value: string, now: Date = new Date()): boolean => {
  if (!DATE_SHAPE.test(value)) return false;
  const [year = 0, month = 0, day = 0] = value.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(parsed.getTime()) || toIsoDate(parsed) !== value) return false;
  const latest = toIsoDate(
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1))
  );
  return value >= MIN_DATE_ISO && value <= latest;
};

export const dateHelper = { isValidServiceDate };
