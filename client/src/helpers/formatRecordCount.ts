import { groupThousands } from "@/helpers/groupThousands";

import { texts } from "@/constants/texts";

export const formatRecordCount = (count: number): string => {
  if (count === 0) return texts.vehicleNoRecords;
  if (count === 1) return texts.vehicleOneRecord;
  return texts.vehicleRecordCount(groupThousands(count));
};
