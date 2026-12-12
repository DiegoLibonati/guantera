import type { ApiErrorBody, ApiResult } from "@/types/api";
import type {
  LastRecord,
  Me,
  RecordsView,
  ServiceRecord,
  Vehicle,
  VehicleList,
  VehicleRecordsPage,
  VehicleSummary,
} from "@/types/app";

import { searchTerms } from "@/helpers/searchTerms";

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

export const createMockVehicle = (overrides: Partial<Vehicle> = {}): Vehicle => ({
  id: 42,
  plate: "AB 123 CD",
  currentMileage: null,
  records: createMockRecords(),
  ...overrides,
});

export const createMockEmptyVehicle = (overrides: Partial<Vehicle> = {}): Vehicle => ({
  id: 42,
  plate: "AB 123 CD",
  currentMileage: null,
  records: [],
  ...overrides,
});

const MOCK_LAST_RECORD: LastRecord = { date: "2026-03-15", km: 45000 };

export const createMockVehicleSummary = (
  overrides: Partial<VehicleSummary> = {}
): VehicleSummary => {
  const recordCount = overrides.recordCount ?? 3;
  return {
    id: 42,
    plate: "AB 123 CD",
    recordCount,
    lastRecord: recordCount === 0 ? null : MOCK_LAST_RECORD,
    currentMileage: null,
    ...overrides,
  };
};

export const createMockVehicleSummaries = (): VehicleSummary[] => [
  createMockVehicleSummary(),
  createMockVehicleSummary({ id: 57, plate: "A 123 BCD", recordCount: 0 }),
  createMockVehicleSummary({ id: 61, plate: "123 ABC", recordCount: 1 }),
];

export const createMockFullVehicleList = (): VehicleSummary[] =>
  Array.from({ length: 20 }, (_, index) =>
    createMockVehicleSummary({
      id: index + 1,
      plate: `${String.fromCharCode(65 + index)}Z ${String(index).padStart(3, "0")} ZZ`,
      recordCount: 0,
    })
  );

export const createMockMe = (
  vehicles: VehicleSummary[] = createMockVehicleSummaries(),
  page = 1
): Me => {
  const pageCount = Math.max(1, Math.ceil(vehicles.length / 12));
  const shown = Math.min(Math.max(page, 1), pageCount);
  return {
    email: "ana@mail.com",
    vehicleCount: vehicles.length,
    page: shown,
    pageCount,
    vehicles: vehicles.slice((shown - 1) * 12, shown * 12),
  };
};

export const createMockVehicleList = (vehicles: VehicleSummary[], page = 1): VehicleList => {
  const {
    vehicleCount,
    page: shown,
    pageCount,
    vehicles: pageVehicles,
  } = createMockMe(vehicles, page);
  return { vehicleCount, page: shown, pageCount, vehicles: pageVehicles };
};

export const createMockVehicleSummaryList = (count: number): VehicleSummary[] =>
  Array.from({ length: count }, (_, index) =>
    createMockVehicleSummary({
      id: index + 1,
      plate: `AA ${String(index + 1).padStart(3, "0")} AA`,
      recordCount: index % 3,
    })
  );

export const isNewerRecord = (a: ServiceRecord, b: ServiceRecord): number => {
  if (a.date !== b.date) return a.date > b.date ? -1 : 1;
  if (a.km !== b.km) return b.km - a.km;
  return b.id - a.id;
};

export const createMockRecordsPage = (
  records: ServiceRecord[] = [...createMockRecords()].sort(isNewerRecord),
  overrides: Partial<VehicleRecordsPage> = {}
): VehicleRecordsPage => {
  const latest = [...records].sort(isNewerRecord)[0];
  return {
    id: 42,
    plate: "AB 123 CD",
    recordCount: records.length,
    lastRecord: latest ? { date: latest.date, km: latest.km } : null,
    currentMileage: null,
    years: [...new Set(records.map((record) => Number(record.date.slice(0, 4))))].sort(
      (a, b) => b - a
    ),
    year: null,
    matchCount: records.length,
    page: 1,
    pageCount: Math.max(1, Math.ceil(records.length / 10)),
    records,
    ...overrides,
  };
};

export const pageFrom = (vehicle: Vehicle, view: RecordsView): VehicleRecordsPage => {
  const sorted = [...vehicle.records].sort(isNewerRecord);
  const years = [...new Set(sorted.map((record) => Number(record.date.slice(0, 4))))].sort(
    (a, b) => b - a
  );
  const yearFound = view.year !== null && years.includes(view.year);
  const year = yearFound ? view.year : null;
  const terms = searchTerms.toSearchTerms(view.query);
  const matches = sorted.filter(
    (record) =>
      (year === null || record.date.startsWith(`${year}-`)) &&
      terms.every((term) => searchTerms.normalizeSearchText(record.workDone).includes(term))
  );
  const pageCount = Math.max(1, Math.ceil(matches.length / 10));
  const page = view.year !== null && !yearFound ? 1 : Math.min(view.page, pageCount);
  const latest = sorted[0];
  return {
    id: vehicle.id,
    plate: vehicle.plate,
    recordCount: sorted.length,
    lastRecord: latest ? { date: latest.date, km: latest.km } : null,
    currentMileage: vehicle.currentMileage,
    years,
    year,
    matchCount: matches.length,
    page,
    pageCount,
    records: matches.slice((page - 1) * 10, page * 10),
  };
};

export const createMockRecords37 = (): ServiceRecord[] =>
  Array.from({ length: 37 }, (_, index) => {
    const n = index + 1;
    const year = 2015 + Math.floor(index / 4);
    const month = String((index % 4) * 3 + 1).padStart(2, "0");
    return {
      id: n,
      date: `${year}-${month}-10`,
      km: n * 5000,
      workDone: n % 5 === 1 || n % 5 === 3 ? `Cambio de aceite ${n}` : `Service ${n}`,
      costCents: null,
    };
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
