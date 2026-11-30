import type { VehicleSummary } from "@/types/app";

import { groupThousands } from "@/helpers/groupThousands";

import { texts } from "@/constants/texts";

const formatCount = (count: number): string => {
  if (count === 0) return texts.vehicleNoRecords;
  if (count === 1) return texts.vehicleOneRecord;
  return texts.vehicleRecordCount(groupThousands(count));
};

export const formatVehicleItem = (vehicle: VehicleSummary): string =>
  texts.vehicleItem(vehicle.plate, formatCount(vehicle.recordCount));
