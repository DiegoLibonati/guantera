import StorageService, { StorageUnavailableError } from "@/services/storageService";

import { createMockStoredData, seedStoredData } from "@tests/__mocks__/storedData.mock";

describe("storageService", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("readStoredData", () => {
    it("should return null without the key", () => {
      expect(StorageService.readStoredData()).toBeNull();
    });

    it("should return null with invalid JSON", () => {
      localStorage.setItem("guantera", "{not json");
      expect(StorageService.readStoredData()).toBeNull();
    });

    it.each([
      ["without plate", { records: [], nextId: 1 }],
      ["with records that is not an array", { plate: "AB 123 CD", records: {}, nextId: 1 }],
      [
        "with a record whose km is text",
        {
          plate: "AB 123 CD",
          records: [{ id: 1, date: "2026-03-15", km: "45000", workDone: "x", costCents: null }],
          nextId: 2,
        },
      ],
      [
        "with a record without costCents",
        {
          plate: "AB 123 CD",
          records: [{ id: 1, date: "2026-03-15", km: 45000, workDone: "x" }],
          nextId: 2,
        },
      ],
      ["with nextId 0", { plate: "AB 123 CD", records: [], nextId: 0 }],
      ["with null", null],
      [
        "with a record whose id is 0",
        {
          plate: "AB 123 CD",
          records: [{ id: 0, date: "2026-03-15", km: 45000, workDone: "x", costCents: null }],
          nextId: 2,
        },
      ],
      [
        "with a record whose costCents is not an integer",
        {
          plate: "AB 123 CD",
          records: [{ id: 1, date: "2026-03-15", km: 45000, workDone: "x", costCents: 1.5 }],
          nextId: 2,
        },
      ],
      ["with a record that is not an object", { plate: "AB 123 CD", records: ["x"], nextId: 2 }],
    ])("should return null %s", (_name, value) => {
      localStorage.setItem("guantera", JSON.stringify(value));
      expect(StorageService.readStoredData()).toBeNull();
    });

    it("should return null when getItem throws", () => {
      jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
        throw new DOMException("", "SecurityError");
      });
      expect(StorageService.readStoredData()).toBeNull();
    });

    it("should return the stored data", () => {
      seedStoredData(createMockStoredData());
      expect(StorageService.readStoredData()).toEqual(createMockStoredData());
    });
  });

  describe("writeStoredData", () => {
    it("should store the JSON under guantera", () => {
      StorageService.writeStoredData(createMockStoredData());
      expect(JSON.parse(localStorage.getItem("guantera") ?? "")).toEqual(createMockStoredData());
    });

    it.each(["QuotaExceededError", "SecurityError"])(
      "should throw StorageUnavailableError when setItem throws %s",
      (name) => {
        jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
          throw new DOMException("", name);
        });
        expect(() => {
          StorageService.writeStoredData(createMockStoredData());
        }).toThrow(StorageUnavailableError);
      }
    );

    it("should name the error StorageUnavailableError", () => {
      expect(new StorageUnavailableError().name).toBe("StorageUnavailableError");
    });
  });

  describe("removeStoredData", () => {
    it("should remove the key", () => {
      seedStoredData(createMockStoredData());
      StorageService.removeStoredData();
      expect(localStorage.getItem("guantera")).toBeNull();
    });

    it("should throw StorageUnavailableError when removeItem throws", () => {
      jest.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
        throw new DOMException("", "SecurityError");
      });
      expect(() => {
        StorageService.removeStoredData();
      }).toThrow(StorageUnavailableError);
    });
  });
});
