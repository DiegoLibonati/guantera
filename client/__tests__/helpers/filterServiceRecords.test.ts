import type { ServiceRecord } from "@/types/app";

import { filterServiceRecords } from "@/helpers/filterServiceRecords";

const { normalizeSearchText, toSearchTerms, matchesTerms, getRecordYears, filterRecords } =
  filterServiceRecords;

const record = (id: number, date: string, workDone: string): ServiceRecord => ({
  id,
  date,
  km: id * 1000,
  workDone,
  costCents: null,
});

const records: ServiceRecord[] = [
  record(3, "2026-03-15", "Cambio de aceite y filtro"),
  record(2, "2026-01-10", "Rotación de cubiertas"),
  record(1, "2024-06-01", "Cambio de batería"),
];

const matches = (text: string, query: string): boolean =>
  matchesTerms(normalizeSearchText(text), toSearchTerms(query));

describe("filterServiceRecords", () => {
  describe("normalizeSearchText (CL14)", () => {
    it.each([
      ["Rotación", "rotacion"],
      ["Caño", "cano"],
      ["Pingüino", "pinguino"],
      ["ACEITE", "aceite"],
      ["Batería ÁÉÍÓÚ", "bateria aeiou"],
    ])("should turn %p into %p", (text, expected) => {
      expect(normalizeSearchText(text)).toBe(expected);
    });
  });

  describe("toSearchTerms (CL1)", () => {
    it("should split by one or more spaces without empty terms", () => {
      expect(toSearchTerms("  cambio   aceite ")).toEqual(["cambio", "aceite"]);
    });

    it("should normalize the terms", () => {
      expect(toSearchTerms("Batería ACEITE")).toEqual(["bateria", "aceite"]);
    });

    it.each([" ", "", "   "])("should give no terms for %p", (query) => {
      expect(toSearchTerms(query)).toEqual([]);
    });
  });

  describe("matchesTerms (RN13, CL13)", () => {
    it.each(["aceite", "ACEITE", "acei", "cambio aceite", "filtro aceite", "aceite filtro"])(
      "should find Cambio de aceite y filtro with %p",
      (query) => {
        expect(matches("Cambio de aceite y filtro", query)).toBe(true);
      }
    );

    it("should ask for every term", () => {
      expect(matches("Cambio de aceite y filtro", "aceite correa")).toBe(false);
    });

    it("should find Cambio de batería with bateria", () => {
      expect(matches("Cambio de batería", "bateria")).toBe(true);
    });

    it("should find everything without terms", () => {
      expect(matchesTerms("cambio de aceite", [])).toBe(true);
    });
  });

  describe("getRecordYears (RN14)", () => {
    it("should give the years with services without repeating, from the most recent", () => {
      expect(getRecordYears(records)).toEqual(["2026", "2024"]);
    });

    it("should not depend on the order of the records", () => {
      expect(getRecordYears([...records].reverse())).toEqual(["2026", "2024"]);
    });

    it("should give no years without records", () => {
      expect(getRecordYears([])).toEqual([]);
    });
  });

  describe("filterRecords (RN15)", () => {
    it("should keep only the records of the year", () => {
      expect(filterRecords(records, [], "2026").map((item) => item.id)).toEqual([3, 2]);
    });

    it("should keep the records with the terms and the year", () => {
      expect(
        filterRecords(records, toSearchTerms("cambio"), "2026").map((item) => item.id)
      ).toEqual([3]);
    });

    it("should give no record for a year without services", () => {
      expect(filterRecords(records, [], "2025")).toEqual([]);
    });

    it("should keep only the records with every term, in the order received", () => {
      expect(filterRecords(records, toSearchTerms("cambio"), "").map((item) => item.id)).toEqual([
        3, 1,
      ]);
    });

    it("should give every record without terms", () => {
      expect(filterRecords(records, [], "")).toEqual(records);
    });

    it("should give no record when nothing matches", () => {
      expect(filterRecords(records, toSearchTerms("correa"), "")).toEqual([]);
    });

    it("should use the normalized texts it receives", () => {
      const searchTexts = new Map([
        [3, "otra cosa"],
        [2, "rotacion de cubiertas"],
        [1, "cambio de bateria"],
      ]);
      expect(
        filterRecords(records, toSearchTerms("cambio"), "", searchTexts).map((item) => item.id)
      ).toEqual([1]);
    });
  });
});
