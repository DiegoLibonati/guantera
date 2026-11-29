import type { ApiErrorBody, ApiResult } from "@/types/api";
import type { Me, ServiceRecord, Vehicle } from "@/types/app";

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
}

const createMockRecords = (): ServiceRecord[] => [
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
];

export const createMockVehicle = (): Vehicle => ({
  id: 42,
  plate: "AB 123 CD",
  records: createMockRecords(),
});

export const createMockEmptyVehicle = (): Vehicle => ({
  id: 42,
  plate: "AB 123 CD",
  records: [],
});

export const createMockMe = (vehicle: Vehicle | null = createMockVehicle()): Me => ({
  email: "ana@mail.com",
  vehicle,
});

export const apiOk = <T>(data: T, status = 200): ApiResult<T> => ({ ok: true, status, data });

export const apiHttpError = <T>(status: number, body: ApiErrorBody): ApiResult<T> => ({
  ok: false,
  kind: "http",
  status,
  body,
});

export const apiNetworkError = <T>(): ApiResult<T> => ({ ok: false, kind: "network" });

export const deferred = <T>(): Deferred<T> => {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
};
