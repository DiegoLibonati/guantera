import type { CurrentMileage, Me, Result, SessionAccount, Vehicle } from "@/types/app";

import VehicleDAO from "@/daos/vehicle.dao";

import { dateHelper } from "@/helpers/date.helper";
import { dbErrorHelper } from "@/helpers/db_error.helper";
import { plateHelper } from "@/helpers/plate.helper";

import { ERROR_CODES } from "@/constants/codes.constant";
import { MAX_VEHICLES, VEHICLE_PLATE_KEY, VEHICLE_REQUEST_KEY } from "@/constants/vars.constant";

interface SavedVehicle {
  id: number;
  plate: string;
}

interface AddedVehicle {
  vehicle: SavedVehicle;
  created: boolean;
}

const isVehicleConflict = (error: unknown): boolean =>
  dbErrorHelper.isUniqueViolation(error, VEHICLE_PLATE_KEY) ||
  dbErrorHelper.isUniqueViolation(error, VEHICLE_REQUEST_KEY);

const VehicleService = {
  getMe: async (account: SessionAccount, page: number): Promise<Result<Me>> => {
    const me = await VehicleDAO.findMe(account.id, page);
    if (me === null) return { ok: false, code: ERROR_CODES.sessionClosed };
    return { ok: true, value: me };
  },

  getVehicle: async (account: SessionAccount, vehicleId: number): Promise<Result<Vehicle>> => {
    const vehicle = await VehicleDAO.findById(vehicleId, account.id);
    if (vehicle === null) return { ok: false, code: ERROR_CODES.vehicleNotFound };
    return { ok: true, value: vehicle };
  },

  add: async (
    account: SessionAccount,
    requestId: string,
    plate: string
  ): Promise<Result<AddedVehicle>> => {
    if (!plateHelper.isNormalizedPlate(plate))
      return { ok: false, code: ERROR_CODES.invalidPayload };
    let added: SavedVehicle | null = null;
    let conflict = false;
    try {
      added = await VehicleDAO.add(account.id, plate, requestId, MAX_VEHICLES);
    } catch (error) {
      if (!isVehicleConflict(error)) throw error;
      conflict = true;
    }
    if (added !== null) return { ok: true, value: { vehicle: added, created: true } };
    const existing = await VehicleDAO.findByRequestId(account.id, requestId);
    if (existing !== null) return { ok: true, value: { vehicle: existing, created: false } };
    return { ok: false, code: conflict ? ERROR_CODES.plateTaken : ERROR_CODES.vehicleLimitReached };
  },

  updatePlate: async (
    account: SessionAccount,
    vehicleId: number,
    plate: string
  ): Promise<Result<SavedVehicle>> => {
    if (!plateHelper.isNormalizedPlate(plate))
      return { ok: false, code: ERROR_CODES.invalidPayload };
    let vehicle: SavedVehicle | null;
    try {
      vehicle = await VehicleDAO.updatePlate(vehicleId, account.id, plate);
    } catch (error) {
      if (dbErrorHelper.isUniqueViolation(error, VEHICLE_PLATE_KEY)) {
        return { ok: false, code: ERROR_CODES.plateTaken };
      }
      throw error;
    }
    if (vehicle === null) return { ok: false, code: ERROR_CODES.vehicleNotFound };
    return { ok: true, value: vehicle };
  },

  updateMileage: async (
    account: SessionAccount,
    vehicleId: number,
    { km, date }: CurrentMileage
  ): Promise<Result<CurrentMileage>> => {
    if (!dateHelper.isValidServiceDate(date))
      return { ok: false, code: ERROR_CODES.invalidPayload };
    const saved = await VehicleDAO.updateMileage(vehicleId, account.id, km, date);
    if (saved === null) return { ok: false, code: ERROR_CODES.vehicleNotFound };
    return { ok: true, value: saved };
  },

  delete: async (account: SessionAccount, vehicleId: number): Promise<Result<null>> => {
    await VehicleDAO.delete(vehicleId, account.id);
    return { ok: true, value: null };
  },
};

export default VehicleService;
