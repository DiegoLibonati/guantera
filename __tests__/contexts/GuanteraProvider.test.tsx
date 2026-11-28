import { act, render, screen } from "@testing-library/react";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { ServiceRecordData, StoredData } from "@/types/app";
import type { ActionResult, GuanteraContext } from "@/types/contexts";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import {
  createMockEmptyStoredData,
  createMockStoredData,
  seedStoredData,
} from "@tests/__mocks__/storedData.mock";

let context: GuanteraContext | null = null;

const Probe = (): JSX.Element => {
  context = useGuanteraContext();
  return <p data-testid="probe">{context.data ? JSON.stringify(context.data) : "sin datos"}</p>;
};

const renderProvider = (): RenderResult => {
  return render(
    <GuanteraProvider>
      <Probe />
    </GuanteraProvider>
  );
};

const getContext = (): GuanteraContext => {
  if (!context) throw new Error("sin contexto");
  return context;
};

const run = (action: (ctx: GuanteraContext) => ActionResult): ActionResult => {
  let result: ActionResult = { ok: false, reason: "notFound" };
  act(() => {
    result = action(getContext());
  });
  return result;
};

const readKey = (): StoredData | null => {
  const raw = localStorage.getItem("guantera");
  return raw === null ? null : (JSON.parse(raw) as StoredData);
};

const newRecord: ServiceRecordData = {
  date: "2026-11-20",
  km: 50000,
  workDone: "Cambio de pastillas",
  costCents: 1200000,
};

describe("GuanteraProvider", () => {
  beforeEach(() => {
    localStorage.clear();
    context = null;
  });

  describe("initial state", () => {
    it("should start with null data without the key", () => {
      renderProvider();
      expect(getContext().data).toBeNull();
      expect(screen.getByTestId("probe")).toHaveTextContent("sin datos");
    });

    it("should read data from localStorage", () => {
      seedStoredData(createMockStoredData());
      renderProvider();
      expect(getContext().data).toEqual(createMockStoredData());
    });
  });

  describe("registerPlate", () => {
    it("should write a new vehicle", () => {
      renderProvider();
      expect(run((ctx) => ctx.registerPlate("AB 123 CD"))).toEqual({ ok: true });
      expect(readKey()).toEqual({ plate: "AB 123 CD", records: [], nextId: 1 });
      expect(getContext().data).toEqual({ plate: "AB 123 CD", records: [], nextId: 1 });
    });

    it("should not overwrite a vehicle registered by another tab", () => {
      renderProvider();
      seedStoredData(createMockStoredData());
      expect(run((ctx) => ctx.registerPlate("ZZ 999 ZZ"))).toEqual({
        ok: false,
        reason: "notFound",
      });
      expect(readKey()).toEqual(createMockStoredData());
      expect(getContext().data).toEqual(createMockStoredData());
    });
  });

  describe("addRecord", () => {
    it("should use nextId as id and store nextId + 1", () => {
      seedStoredData(createMockStoredData());
      renderProvider();
      expect(run((ctx) => ctx.addRecord(newRecord))).toEqual({ ok: true });
      const stored = readKey();
      expect(stored?.nextId).toBe(5);
      expect(stored?.records).toContainEqual({ id: 4, ...newRecord });
      expect(getContext().data).toEqual(stored);
    });

    it("should keep a record written by another tab without an event", () => {
      seedStoredData(createMockEmptyStoredData());
      renderProvider();
      const otherTab: StoredData = {
        plate: "AB 123 CD",
        records: [
          { id: 1, date: "2026-11-01", km: 1000, workDone: "Otra pestaña", costCents: null },
        ],
        nextId: 2,
      };
      seedStoredData(otherTab);
      run((ctx) => ctx.addRecord(newRecord));
      const stored = readKey();
      expect(stored?.records).toEqual([
        { id: 1, date: "2026-11-01", km: 1000, workDone: "Otra pestaña", costCents: null },
        { id: 2, ...newRecord },
      ]);
      expect(stored?.nextId).toBe(3);
    });
  });

  describe("updateRecord", () => {
    it("should keep the id", () => {
      seedStoredData(createMockStoredData());
      renderProvider();
      expect(run((ctx) => ctx.updateRecord(3, newRecord))).toEqual({ ok: true });
      const stored = readKey();
      expect(stored?.records).toContainEqual({ id: 3, ...newRecord });
      expect(stored?.records).toHaveLength(3);
      expect(stored?.nextId).toBe(4);
    });

    it("should return notFound and not write when the id is gone", () => {
      seedStoredData(createMockStoredData());
      renderProvider();
      const spy = jest.spyOn(Storage.prototype, "setItem");
      expect(run((ctx) => ctx.updateRecord(99, newRecord))).toEqual({
        ok: false,
        reason: "notFound",
      });
      expect(spy).not.toHaveBeenCalled();
    });
  });

  describe("deleteRecord", () => {
    it("should filter the record without changing nextId", () => {
      seedStoredData(createMockStoredData());
      renderProvider();
      expect(run((ctx) => ctx.deleteRecord(1))).toEqual({ ok: true });
      const stored = readKey();
      expect(stored?.records.map((record) => record.id)).toEqual([2, 3]);
      expect(stored?.nextId).toBe(4);
      expect(getContext().data).toEqual(stored);
    });

    it("should return notFound when the record no longer exists", () => {
      seedStoredData(createMockStoredData());
      renderProvider();
      expect(run((ctx) => ctx.deleteRecord(99))).toEqual({ ok: false, reason: "notFound" });
      expect(readKey()).toEqual(createMockStoredData());
    });
  });

  describe("updatePlate", () => {
    it("should keep records and nextId", () => {
      seedStoredData(createMockStoredData());
      renderProvider();
      expect(run((ctx) => ctx.updatePlate("AC 456 DE"))).toEqual({ ok: true });
      expect(readKey()).toEqual({ ...createMockStoredData(), plate: "AC 456 DE" });
      expect(getContext().data?.plate).toBe("AC 456 DE");
    });
  });

  describe("deleteVehicle", () => {
    it("should remove the key and leave data null", () => {
      seedStoredData(createMockStoredData());
      renderProvider();
      expect(run((ctx) => ctx.deleteVehicle())).toEqual({ ok: true });
      expect(localStorage.getItem("guantera")).toBeNull();
      expect(getContext().data).toBeNull();
    });
  });

  describe("without the key", () => {
    it.each<[string, (ctx: GuanteraContext) => ActionResult]>([
      ["updatePlate", (ctx): ActionResult => ctx.updatePlate("AC 456 DE")],
      ["deleteVehicle", (ctx): ActionResult => ctx.deleteVehicle()],
      ["addRecord", (ctx): ActionResult => ctx.addRecord(newRecord)],
      ["updateRecord", (ctx): ActionResult => ctx.updateRecord(1, newRecord)],
      ["deleteRecord", (ctx): ActionResult => ctx.deleteRecord(1)],
    ])("should return notFound for %s without writing", (_name, action) => {
      seedStoredData(createMockStoredData());
      renderProvider();
      localStorage.clear();
      const setSpy = jest.spyOn(Storage.prototype, "setItem");
      const removeSpy = jest.spyOn(Storage.prototype, "removeItem");
      expect(run(action)).toEqual({ ok: false, reason: "notFound" });
      expect(setSpy).not.toHaveBeenCalled();
      expect(removeSpy).not.toHaveBeenCalled();
      expect(getContext().data).toBeNull();
    });
  });

  describe("storage errors", () => {
    it.each<[string, (ctx: GuanteraContext) => ActionResult]>([
      ["updatePlate", (ctx): ActionResult => ctx.updatePlate("AC 456 DE")],
      ["addRecord", (ctx): ActionResult => ctx.addRecord(newRecord)],
      ["updateRecord", (ctx): ActionResult => ctx.updateRecord(1, newRecord)],
      ["deleteRecord", (ctx): ActionResult => ctx.deleteRecord(1)],
    ])("should return storage for %s when setItem throws", (_name, action) => {
      seedStoredData(createMockStoredData());
      renderProvider();
      jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new DOMException("", "QuotaExceededError");
      });
      expect(run(action)).toEqual({ ok: false, reason: "storage" });
      expect(getContext().data).toEqual(createMockStoredData());
      expect(readKey()).toEqual(createMockStoredData());
    });

    it("should return storage for registerPlate when setItem throws", () => {
      renderProvider();
      jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new DOMException("", "SecurityError");
      });
      expect(run((ctx) => ctx.registerPlate("AB 123 CD"))).toEqual({
        ok: false,
        reason: "storage",
      });
      expect(getContext().data).toBeNull();
      expect(readKey()).toBeNull();
    });

    it("should return storage for deleteVehicle when removeItem throws", () => {
      seedStoredData(createMockStoredData());
      renderProvider();
      jest.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
        throw new DOMException("", "SecurityError");
      });
      expect(run((ctx) => ctx.deleteVehicle())).toEqual({ ok: false, reason: "storage" });
      expect(getContext().data).toEqual(createMockStoredData());
      expect(readKey()).toEqual(createMockStoredData());
    });
  });

  describe("storage event", () => {
    it("should read again with the guantera key", () => {
      renderProvider();
      seedStoredData(createMockStoredData());
      act(() => {
        window.dispatchEvent(new StorageEvent("storage", { key: "guantera" }));
      });
      expect(getContext().data).toEqual(createMockStoredData());
    });

    it("should read again with a null key", () => {
      seedStoredData(createMockStoredData());
      renderProvider();
      localStorage.clear();
      act(() => {
        window.dispatchEvent(new StorageEvent("storage", { key: null }));
      });
      expect(getContext().data).toBeNull();
    });

    it("should ignore other keys", () => {
      renderProvider();
      seedStoredData(createMockStoredData());
      act(() => {
        window.dispatchEvent(new StorageEvent("storage", { key: "otra" }));
      });
      expect(getContext().data).toBeNull();
    });

    it("should stop listening after unmount", () => {
      const view = renderProvider();
      const removeSpy = jest.spyOn(window, "removeEventListener");
      view.unmount();
      expect(removeSpy).toHaveBeenCalledWith("storage", expect.any(Function));
    });
  });

  describe("useGuanteraContext", () => {
    it("should throw outside the Provider", () => {
      jest.spyOn(console, "error").mockImplementation(() => undefined);
      expect(() => render(<Probe />)).toThrow(
        "useGuanteraContext tiene que usarse dentro de GuanteraProvider"
      );
    });
  });
});
