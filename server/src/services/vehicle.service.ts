import type { Me, Result, SessionAccount } from "@/types/app";

import VehicleDAO from "@/daos/vehicle.dao";

import { plateHelper } from "@/helpers/plate.helper";

interface SavedVehicle {
  id: number;
  plate: string;
}

const VehicleService = {
  getMe: async (account: SessionAccount): Promise<Result<Me>> => {
    const me = await VehicleDAO.findMe(account.id);
    if (me === null) return { ok: false, code: "sessionClosed" };
    return { ok: true, value: me };
  },

  register: async (account: SessionAccount, plate: string): Promise<Result<SavedVehicle>> => {
    if (!plateHelper.isNormalizedPlate(plate)) return { ok: false, code: "invalidPayload" };
    return { ok: true, value: await VehicleDAO.register(account.id, plate) };
  },

  updatePlate: async (
    account: SessionAccount,
    vehicleId: number,
    plate: string
  ): Promise<Result<SavedVehicle>> => {
    if (!plateHelper.isNormalizedPlate(plate)) return { ok: false, code: "invalidPayload" };
    const vehicle = await VehicleDAO.updatePlate(vehicleId, account.id, plate);
    if (vehicle === null) return { ok: false, code: "vehicleNotFound" };
    return { ok: true, value: vehicle };
  },

  delete: async (account: SessionAccount, vehicleId: number): Promise<Result<null>> => {
    await VehicleDAO.delete(vehicleId, account.id);
    return { ok: true, value: null };
  },
};

export default VehicleService;
