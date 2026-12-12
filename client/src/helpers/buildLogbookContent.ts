import type { LogbookContent, Vehicle } from "@/types/app";

import { formatCost } from "@/helpers/formatCost";
import { formatDate } from "@/helpers/formatDate";
import { formatKm } from "@/helpers/formatKm";
import { getLogbookFileName } from "@/helpers/getLogbookFileName";
import { sortServiceRecords } from "@/helpers/sortServiceRecords";

import { texts } from "@/constants/texts";

export const buildLogbookContent = (
  data: Pick<Vehicle, "plate" | "records" | "currentMileage">,
  todayIso: string
): LogbookContent => {
  const count = data.records.length;
  const totalPages = count + 1;
  return {
    fileName: getLogbookFileName(data.plate),
    cover: {
      title: texts.appName,
      subtitle: texts.logbookSubtitle,
      plate: data.plate,
      mileage: data.currentMileage
        ? texts.coverMileage(formatKm(data.currentMileage.km), formatDate(data.currentMileage.date))
        : null,
      downloadedOn: texts.downloadedOn(formatDate(todayIso)),
      recordCount: texts.recordCount(count),
      footer: texts.pageFooter(1, totalPages),
    },
    pages: sortServiceRecords.sortServiceRecordsForLogbook(data.records).map((record, index) => ({
      heading: texts.recordHeading(index + 1),
      date: formatDate(record.date),
      km: formatKm(record.km),
      workDone: record.workDone,
      cost: formatCost(record.costCents),
      footer: texts.pageFooter(index + 2, totalPages),
    })),
    totalPages,
  };
};
