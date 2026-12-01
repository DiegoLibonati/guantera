import type { LastRecord } from "@/types/app";

import { formatDate } from "@/helpers/formatDate";
import { formatKm } from "@/helpers/formatKm";

import { texts } from "@/constants/texts";

export const formatLastRecord = (record: LastRecord): string =>
  texts.lastRecord(formatDate(record.date), formatKm(record.km));
