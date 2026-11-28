import type { ServiceRecord, StoredData } from "@/types/app";

import { STORAGE_KEY } from "@/constants/vars";

export class StorageUnavailableError extends Error {
  override name = "StorageUnavailableError";
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isPositiveInteger = (value: unknown): boolean =>
  Number.isInteger(value) && Number(value) >= 1;

const isServiceRecord = (value: unknown): value is ServiceRecord =>
  isObject(value) &&
  isPositiveInteger(value.id) &&
  typeof value.date === "string" &&
  Number.isInteger(value.km) &&
  typeof value.workDone === "string" &&
  (value.costCents === null || Number.isInteger(value.costCents));

const isStoredData = (value: unknown): value is StoredData =>
  isObject(value) &&
  typeof value.plate === "string" &&
  isPositiveInteger(value.nextId) &&
  Array.isArray(value.records) &&
  value.records.every(isServiceRecord);

const StorageService = {
  readStoredData: (): StoredData | null => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw === null) return null;
      const parsed: unknown = JSON.parse(raw);
      return isStoredData(parsed) ? parsed : null;
    } catch {
      return null;
    }
  },

  writeStoredData: (data: StoredData): void => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      throw new StorageUnavailableError();
    }
  },

  removeStoredData: (): void => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      throw new StorageUnavailableError();
    }
  },
};

export default StorageService;
