import type { ApiResult } from "@/types/api";
import type { ServiceRecord, Vehicle, VehicleSummary } from "@/types/app";

import VehicleService from "@/services/vehicleService";

import { apiHttpError, apiOk, createMockMe, pageFrom } from "@tests/__mocks__/vehicle.mock";

const notFound = <T>(code: "vehicleNotFound" | "serviceNotFound"): Promise<ApiResult<T>> =>
  Promise.resolve(apiHttpError<T>(404, { code }));

const raiseMileage = (vehicle: Vehicle, { km, date }: ServiceRecord): void => {
  if (vehicle.currentMileage === null || vehicle.currentMileage.km < km) {
    vehicle.currentMileage = { km, date };
  }
};

export const serveVehicleList = (initial: readonly VehicleSummary[]): VehicleSummary[] => {
  const list = [...initial];
  jest
    .mocked(VehicleService)
    .getMe.mockImplementation((page) => Promise.resolve(apiOk(createMockMe(list, page))));
  return list;
};

export const serveVehicles = (initial: readonly Vehicle[]): Map<number, Vehicle> => {
  const mocked = jest.mocked(VehicleService);
  const vehicles = new Map(
    initial.map((vehicle) => [vehicle.id, { ...vehicle, records: [...vehicle.records] }])
  );
  let nextId = Math.max(0, ...initial.flatMap((vehicle) => vehicle.records.map((r) => r.id))) + 1;

  mocked.getVehicle.mockImplementation((vehicleId) => {
    const vehicle = vehicles.get(vehicleId);
    if (!vehicle) return notFound("vehicleNotFound");
    return Promise.resolve(apiOk({ ...vehicle, records: [...vehicle.records] }));
  });

  mocked.searchRecords.mockImplementation((vehicleId, view) => {
    const vehicle = vehicles.get(vehicleId);
    if (!vehicle) return notFound("vehicleNotFound");
    return Promise.resolve(apiOk(pageFrom(vehicle, view)));
  });

  mocked.getRecord.mockImplementation((vehicleId, id) => {
    const vehicle = vehicles.get(vehicleId);
    if (!vehicle) return notFound("vehicleNotFound");
    const record = vehicle.records.find((item) => item.id === id);
    if (!record) return notFound("serviceNotFound");
    return Promise.resolve(apiOk(record));
  });

  mocked.addRecord.mockImplementation((vehicleId, _requestId, data) => {
    const vehicle = vehicles.get(vehicleId);
    if (!vehicle) return notFound("vehicleNotFound");
    const saved = { id: nextId, ...data };
    nextId += 1;
    vehicle.records = [...vehicle.records, saved];
    raiseMileage(vehicle, saved);
    return Promise.resolve(apiOk(saved, 201));
  });

  mocked.updateRecord.mockImplementation((vehicleId, id, data) => {
    const vehicle = vehicles.get(vehicleId);
    if (!vehicle) return notFound("vehicleNotFound");
    const previous = vehicle.records.find((item) => item.id === id);
    if (!previous) return notFound("serviceNotFound");
    const saved = { id, ...data };
    vehicle.records = vehicle.records.map((item) => (item.id === id ? saved : item));
    if (saved.km !== previous.km) raiseMileage(vehicle, saved);
    return Promise.resolve(apiOk(saved));
  });

  mocked.deleteRecord.mockImplementation((vehicleId, id) => {
    const vehicle = vehicles.get(vehicleId);
    if (!vehicle) return notFound("vehicleNotFound");
    vehicle.records = vehicle.records.filter((item) => item.id !== id);
    return Promise.resolve(apiOk(null, 204));
  });

  mocked.updatePlate.mockImplementation((vehicleId, plate) => {
    const vehicle = vehicles.get(vehicleId);
    if (!vehicle) return notFound("vehicleNotFound");
    vehicle.plate = plate;
    return Promise.resolve(apiOk({ id: vehicleId, plate }));
  });

  mocked.updateMileage.mockImplementation((vehicleId, km, date) => {
    const vehicle = vehicles.get(vehicleId);
    if (!vehicle) return notFound("vehicleNotFound");
    vehicle.currentMileage = { km, date };
    return Promise.resolve(apiOk({ km, date }));
  });

  mocked.deleteVehicle.mockImplementation((vehicleId) => {
    if (!vehicles.delete(vehicleId)) return notFound("vehicleNotFound");
    return Promise.resolve(apiOk(null, 204));
  });

  return vehicles;
};

export const serveAccount = (initial: readonly VehicleSummary[]): VehicleSummary[] => {
  const mocked = jest.mocked(VehicleService);
  const list = serveVehicleList(initial);
  const vehicles = serveVehicles(
    initial.map(({ id, plate, currentMileage }) => ({ id, plate, currentMileage, records: [] }))
  );
  let nextVehicleId = Math.max(0, ...initial.map((summary) => summary.id)) + 1;

  mocked.addVehicle.mockImplementation((_requestId, plate) => {
    const id = nextVehicleId;
    nextVehicleId += 1;
    list.push({ id, plate, recordCount: 0, lastRecord: null, currentMileage: null });
    vehicles.set(id, { id, plate, currentMileage: null, records: [] });
    return Promise.resolve(apiOk({ id, plate }, 201));
  });

  mocked.deleteVehicle.mockImplementation((vehicleId) => {
    const index = list.findIndex((summary) => summary.id === vehicleId);
    if (index === -1 || !vehicles.delete(vehicleId)) return notFound("vehicleNotFound");
    list.splice(index, 1);
    return Promise.resolve(apiOk(null, 204));
  });

  return list;
};
