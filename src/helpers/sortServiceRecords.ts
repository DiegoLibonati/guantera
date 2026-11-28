import type { ServiceRecord } from "@/types/app";

const compareForLogbook = (a: ServiceRecord, b: ServiceRecord): number => {
  if (a.date !== b.date) return a.date < b.date ? -1 : 1;
  if (a.km !== b.km) return a.km - b.km;
  return a.id - b.id;
};

const sortServiceRecordsForLogbook = (records: readonly ServiceRecord[]): ServiceRecord[] =>
  [...records].sort(compareForLogbook);

const sortServiceRecordsForList = (records: readonly ServiceRecord[]): ServiceRecord[] =>
  sortServiceRecordsForLogbook(records).reverse();

export const sortServiceRecords = {
  sortServiceRecordsForLogbook,
  sortServiceRecordsForList,
};
