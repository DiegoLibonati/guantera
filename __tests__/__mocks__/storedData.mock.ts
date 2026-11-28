import type { StoredData } from "@/types/app";

import { STORAGE_KEY } from "@/constants/vars";

export const createMockStoredData = (): StoredData => ({
  plate: "AB 123 CD",
  records: [
    {
      id: 1,
      date: "2026-03-15",
      km: 45200,
      workDone: "Cambio de aceite y filtro de aceite",
      costCents: 8500000,
    },
    {
      id: 2,
      date: "2026-01-10",
      km: 30000,
      workDone: "Service de los 30.000\nCambio de correa",
      costCents: null,
    },
    {
      id: 3,
      date: "2026-03-15",
      km: 45000,
      workDone: "Rotación de cubiertas",
      costCents: 0,
    },
  ],
  nextId: 4,
});

export const createMockEmptyStoredData = (): StoredData => ({
  plate: "AB 123 CD",
  records: [],
  nextId: 1,
});

export const seedStoredData = (data: StoredData): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
};
