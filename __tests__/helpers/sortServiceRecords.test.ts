import type { ServiceRecord } from "@/types/app";

import { sortServiceRecords } from "@/helpers/sortServiceRecords";

import { createMockStoredData } from "@tests/__mocks__/storedData.mock";

const { sortServiceRecordsForList, sortServiceRecordsForLogbook } = sortServiceRecords;

const twins: ServiceRecord[] = [
  { id: 7, date: "2026-05-01", km: 50000, workDone: "Segundo", costCents: null },
  { id: 3, date: "2026-05-01", km: 50000, workDone: "Primero", costCents: null },
];

describe("sortServiceRecords", () => {
  it("should sort the logbook by date and km ascending", () => {
    const sorted = sortServiceRecordsForLogbook(createMockStoredData().records);
    expect(sorted.map((record) => record.km)).toEqual([30000, 45000, 45200]);
  });

  it("should sort the list from the most recent", () => {
    const sorted = sortServiceRecordsForList(createMockStoredData().records);
    expect(sorted.map((record) => record.km)).toEqual([45200, 45000, 30000]);
  });

  it("should break ties by id: first loaded first in the logbook and last in the list", () => {
    expect(sortServiceRecordsForLogbook(twins).map((record) => record.id)).toEqual([3, 7]);
    expect(sortServiceRecordsForList(twins).map((record) => record.id)).toEqual([7, 3]);
  });

  it("should put an older date first in the logbook and last in the list", () => {
    const records: ServiceRecord[] = [
      ...createMockStoredData().records,
      { id: 4, date: "2020-01-01", km: 99000, workDone: "Viejo", costCents: null },
    ];
    expect(sortServiceRecordsForLogbook(records)[0]?.id).toBe(4);
    expect(sortServiceRecordsForList(records).at(-1)?.id).toBe(4);
  });

  it("should make the list exactly the logbook reversed", () => {
    const records = [...createMockStoredData().records, ...twins];
    expect(sortServiceRecordsForList(records)).toEqual(
      [...sortServiceRecordsForLogbook(records)].reverse()
    );
  });

  it("should not modify the received array", () => {
    const records = createMockStoredData().records;
    const ids = records.map((record) => record.id);
    sortServiceRecordsForLogbook(records);
    sortServiceRecordsForList(records);
    expect(records.map((record) => record.id)).toEqual(ids);
  });
});
