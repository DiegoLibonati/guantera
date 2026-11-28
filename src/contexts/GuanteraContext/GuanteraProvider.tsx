import { useEffect, useState } from "react";

import type { JSX } from "react";
import type { ServiceRecordData, StoredData } from "@/types/app";
import type { ActionResult } from "@/types/contexts";
import type { GuanteraProviderProps } from "@/types/props";

import { GuanteraContext } from "@/contexts/GuanteraContext/GuanteraContext";

import StorageService, { StorageUnavailableError } from "@/services/storageService";

import { STORAGE_KEY } from "@/constants/vars";

export const GuanteraProvider = ({ children }: GuanteraProviderProps): JSX.Element => {
  const [data, setData] = useState<StoredData | null>(() => StorageService.readStoredData());

  useEffect(() => {
    const handleStorage = (event: StorageEvent): void => {
      if (event.key === STORAGE_KEY || event.key === null) setData(StorageService.readStoredData());
    };
    window.addEventListener("storage", handleStorage);
    return (): void => {
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const notFound = (current: StoredData | null): ActionResult => {
    setData(current);
    return { ok: false, reason: "notFound" };
  };

  const commit = (next: StoredData | null): ActionResult => {
    try {
      if (next === null) StorageService.removeStoredData();
      else StorageService.writeStoredData(next);
    } catch (error) {
      if (error instanceof StorageUnavailableError) return { ok: false, reason: "storage" };
      throw error;
    }
    setData(next);
    return { ok: true };
  };

  const registerPlate = (plate: string): ActionResult => {
    const current = StorageService.readStoredData();
    if (current !== null) return notFound(current);
    return commit({ plate, records: [], nextId: 1 });
  };

  const updatePlate = (plate: string): ActionResult => {
    const current = StorageService.readStoredData();
    if (current === null) return notFound(current);
    return commit({ ...current, plate });
  };

  const deleteVehicle = (): ActionResult => {
    const current = StorageService.readStoredData();
    if (current === null) return notFound(current);
    return commit(null);
  };

  const addRecord = (record: ServiceRecordData): ActionResult => {
    const current = StorageService.readStoredData();
    if (current === null) return notFound(current);
    return commit({
      ...current,
      records: [...current.records, { id: current.nextId, ...record }],
      nextId: current.nextId + 1,
    });
  };

  const updateRecord = (id: number, record: ServiceRecordData): ActionResult => {
    const current = StorageService.readStoredData();
    if (current?.records.some((item) => item.id === id) !== true) return notFound(current);
    return commit({
      ...current,
      records: current.records.map((item) => (item.id === id ? { id, ...record } : item)),
    });
  };

  const deleteRecord = (id: number): ActionResult => {
    const current = StorageService.readStoredData();
    if (current?.records.some((item) => item.id === id) !== true) return notFound(current);
    return commit({ ...current, records: current.records.filter((item) => item.id !== id) });
  };

  return (
    <GuanteraContext.Provider
      value={{
        data,
        registerPlate,
        updatePlate,
        deleteVehicle,
        addRecord,
        updateRecord,
        deleteRecord,
      }}
    >
      {children}
    </GuanteraContext.Provider>
  );
};
