import type { ServiceRecord } from "@/types/app";

const DIACRITICS = /\p{M}/gu;

const SPACES = /\s+/;

const normalizeSearchText = (text: string): string =>
  text.normalize("NFD").replace(DIACRITICS, "").toLowerCase();

const toSearchTerms = (query: string): string[] =>
  normalizeSearchText(query)
    .split(SPACES)
    .filter((term) => term !== "");

const matchesTerms = (normalizedText: string, terms: readonly string[]): boolean =>
  terms.every((term) => normalizedText.includes(term));

const getRecordYears = (records: readonly ServiceRecord[]): string[] =>
  [...new Set(records.map((record) => record.date.slice(0, 4)))].sort().reverse();

const filterRecords = (
  records: readonly ServiceRecord[],
  terms: readonly string[],
  year: string,
  searchTexts?: ReadonlyMap<number, string>
): ServiceRecord[] =>
  records.filter(
    (record) =>
      (year === "" || record.date.startsWith(`${year}-`)) &&
      matchesTerms(searchTexts?.get(record.id) ?? normalizeSearchText(record.workDone), terms)
  );

export const filterServiceRecords = {
  normalizeSearchText,
  toSearchTerms,
  matchesTerms,
  getRecordYears,
  filterRecords,
};
