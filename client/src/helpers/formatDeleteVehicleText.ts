import { groupThousands } from "@/helpers/groupThousands";

import { texts } from "@/constants/texts";

export const formatDeleteVehicleText = (count: number): string => {
  if (count === 0) return texts.cannotUndo;
  if (count === 1) return texts.deleteVehicleOneRecord;
  return texts.deleteVehicleRecords(groupThousands(count));
};
