import { act, render, screen, waitFor } from "@testing-library/react";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { ServiceRecordData } from "@/types/app";
import type { GuanteraContext } from "@/types/contexts";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import VehicleService from "@/services/vehicleService";

import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockMe,
  createMockVehicle,
  createMockVehicleSummaries,
  createMockVehicleSummary,
  deferred,
} from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

let context: GuanteraContext | null = null;

const Probe = (): JSX.Element => {
  context = useGuanteraContext();
  return <p data-testid="status">{context.status}</p>;
};

const renderProvider = (): RenderResult =>
  render(
    <GuanteraProvider>
      <Probe />
    </GuanteraProvider>
  );

const getContext = (): GuanteraContext => {
  if (!context) throw new Error("sin contexto");
  return context;
};

const renderSignedIn = async (me = createMockMe()): Promise<void> => {
  mockedService.getMe.mockResolvedValueOnce(apiOk(me));
  renderProvider();
  await waitFor(() => {
    expect(getContext().status).toBe("signedIn");
  });
};

const run = async <T,>(action: (ctx: GuanteraContext) => Promise<T>): Promise<T> => {
  let result: T | undefined;
  await act(async () => {
    result = await action(getContext());
  });
  return result as T;
};

const renderOpened = async (): Promise<void> => {
  await renderSignedIn();
  mockedService.getVehicle.mockResolvedValueOnce(apiOk(createMockVehicle()));
  await run((ctx) => ctx.openVehicle(42));
  mockedService.getVehicle.mockClear();
};

const newRecord: ServiceRecordData = {
  date: "2026-11-20",
  km: 50000,
  workDone: "Cambio de pastillas",
  costCents: 1200000,
};

beforeEach(() => {
  context = null;
});

describe("GuanteraProvider", () => {
  describe("on mount", () => {
    it("should start loading and call getMe once", () => {
      const pending = deferred<ReturnType<typeof apiOk>>();
      mockedService.getMe.mockReturnValue(pending.promise as never);
      renderProvider();
      expect(screen.getByTestId("status")).toHaveTextContent("loading");
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
    });

    it("should be signedIn with email and vehicles, and no open vehicle, on 200", async () => {
      await renderSignedIn();
      expect(getContext().email).toBe("ana@mail.com");
      expect(getContext().vehicles).toEqual(createMockVehicleSummaries());
      expect(getContext().vehicle).toBeNull();
      expect(mockedService.getVehicle).not.toHaveBeenCalled();
    });

    it("should be signedOut without notice on 401 noSession", async () => {
      mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
      renderProvider();
      await waitFor(() => {
        expect(getContext().status).toBe("signedOut");
      });
      expect(getContext().signOutNotice).toBeNull();
    });

    it("should be signedOut with sessionClosed on 401 sessionClosed", async () => {
      mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
      renderProvider();
      await waitFor(() => {
        expect(getContext().status).toBe("signedOut");
      });
      expect(getContext().signOutNotice).toBe("sessionClosed");
    });

    it("should be loadError without connection and reload to signedIn", async () => {
      mockedService.getMe.mockResolvedValueOnce(apiNetworkError());
      renderProvider();
      await waitFor(() => {
        expect(getContext().status).toBe("loadError");
      });
      const pending = deferred<ReturnType<typeof apiOk>>();
      mockedService.getMe.mockReturnValueOnce(pending.promise as never);
      let reloading: Promise<void> = Promise.resolve();
      act(() => {
        reloading = getContext().reload();
      });
      expect(getContext().status).toBe("loading");
      await act(async () => {
        pending.resolve(apiOk(createMockMe()));
        await reloading;
      });
      expect(getContext().status).toBe("signedIn");
    });
  });

  describe("last service (US5, RN12)", () => {
    it("should keep lastRecord of each vehicle as it arrives from getMe", async () => {
      const vehicles = [
        createMockVehicleSummary({ id: 1, lastRecord: { date: "2026-03-15", km: 45200 } }),
        createMockVehicleSummary({ id: 2, recordCount: 0, lastRecord: null }),
      ];
      await renderSignedIn(createMockMe(vehicles));
      expect(getContext().vehicles).toEqual(vehicles);
    });

    it("should take the new lastRecord when entering Mis vehículos again (CA22)", async () => {
      await renderSignedIn();
      await run((ctx) => ctx.enterMyVehicles());
      const updated = [
        createMockVehicleSummary({ recordCount: 4, lastRecord: { date: "2026-11-20", km: 50000 } }),
      ];
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(updated)));
      await run((ctx) => ctx.enterMyVehicles());
      expect(getContext().vehicles[0]?.lastRecord).toEqual({ date: "2026-11-20", km: 50000 });
    });
  });

  describe("enterMyVehicles", () => {
    it("should use the list from the start the first time without another request (RN4)", async () => {
      await renderSignedIn();
      expect(await run((ctx) => ctx.enterMyVehicles())).toEqual({ ok: true });
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
      expect(getContext().vehicles).toEqual(createMockVehicleSummaries());
    });

    it("should request the list again on the second entry and update it (FR-014)", async () => {
      await renderSignedIn();
      await run((ctx) => ctx.enterMyVehicles());
      const latest = [createMockVehicleSummary({ recordCount: 4 })];
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(latest)));
      expect(await run((ctx) => ctx.enterMyVehicles())).toEqual({ ok: true });
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
      expect(getContext().vehicles).toEqual(latest);
    });

    it("should request the list after discardFreshList", async () => {
      await renderSignedIn();
      act(() => {
        getContext().discardFreshList();
      });
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe([])));
      expect(await run((ctx) => ctx.enterMyVehicles())).toEqual({ ok: true });
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
      expect(getContext().vehicles).toEqual([]);
    });

    it("should forget the open vehicle", async () => {
      await renderOpened();
      expect(getContext().vehicle).toEqual(createMockVehicle());
      await run((ctx) => ctx.enterMyVehicles());
      expect(getContext().vehicle).toBeNull();
    });

    it("should return network without connection", async () => {
      await renderSignedIn();
      await run((ctx) => ctx.enterMyVehicles());
      mockedService.getMe.mockResolvedValueOnce(apiNetworkError());
      expect(await run((ctx) => ctx.enterMyVehicles())).toEqual({
        ok: false,
        reason: "network",
      });
      expect(getContext().status).toBe("signedIn");
    });

    it("should end the session with the notice on sessionClosed", async () => {
      await renderSignedIn();
      await run((ctx) => ctx.enterMyVehicles());
      mockedService.getMe.mockResolvedValueOnce(apiHttpError(401, { code: "sessionClosed" }));
      expect(await run((ctx) => ctx.enterMyVehicles())).toEqual({
        ok: false,
        reason: "sessionClosed",
      });
      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBe("sessionClosed");
    });
  });

  describe("openVehicle", () => {
    it("should request the vehicle and leave it open", async () => {
      await renderSignedIn();
      mockedService.getVehicle.mockResolvedValueOnce(apiOk(createMockVehicle()));
      expect(await run((ctx) => ctx.openVehicle(42))).toEqual({ ok: true });
      expect(mockedService.getVehicle).toHaveBeenCalledWith(42);
      expect(getContext().vehicle).toEqual(createMockVehicle());
    });

    it("should not request anything when that vehicle is already open", async () => {
      await renderOpened();
      expect(await run((ctx) => ctx.openVehicle(42))).toEqual({ ok: true });
      expect(mockedService.getVehicle).not.toHaveBeenCalled();
    });

    it("should return vehicleNotFound on 404 without changing the state", async () => {
      await renderOpened();
      mockedService.getVehicle.mockResolvedValueOnce(
        apiHttpError(404, { code: "vehicleNotFound" })
      );
      expect(await run((ctx) => ctx.openVehicle(57))).toEqual({
        ok: false,
        reason: "vehicleNotFound",
      });
      expect(getContext().vehicle).toEqual(createMockVehicle());
    });

    it("should return network without connection", async () => {
      await renderSignedIn();
      mockedService.getVehicle.mockResolvedValueOnce(apiNetworkError());
      expect(await run((ctx) => ctx.openVehicle(42))).toEqual({ ok: false, reason: "network" });
      expect(getContext().vehicle).toBeNull();
    });
  });

  describe("addVehicle", () => {
    it.each([201, 200])(
      "should return the vehicleId and leave it open with no records on %i",
      async (status) => {
        await renderSignedIn();
        mockedService.addVehicle.mockResolvedValue(apiOk({ id: 7, plate: "AC 456 DE" }, status));
        expect(await run((ctx) => ctx.addVehicle("req-1", "AC 456 DE"))).toEqual({
          ok: true,
          vehicleId: 7,
        });
        expect(mockedService.addVehicle).toHaveBeenCalledWith("req-1", "AC 456 DE");
        expect(getContext().vehicle).toEqual({ id: 7, plate: "AC 456 DE", records: [] });
      }
    );

    it.each(["plateTaken", "vehicleLimitReached"] as const)(
      "should return %s on 409",
      async (code) => {
        await renderSignedIn();
        mockedService.addVehicle.mockResolvedValue(apiHttpError(409, { code }));
        expect(await run((ctx) => ctx.addVehicle("req-1", "AB 123 CD"))).toEqual({
          ok: false,
          reason: code,
        });
        expect(getContext().vehicle).toBeNull();
      }
    );

    it("should return network without connection", async () => {
      await renderSignedIn();
      mockedService.addVehicle.mockResolvedValue(apiNetworkError());
      expect(await run((ctx) => ctx.addVehicle("req-1", "AC 456 DE"))).toEqual({
        ok: false,
        reason: "network",
      });
    });
  });

  describe("actions on the open vehicle", () => {
    it("updatePlate should change only the plate", async () => {
      await renderOpened();
      mockedService.updatePlate.mockResolvedValue(apiOk({ id: 42, plate: "AC 456 DE" }));
      expect(await run((ctx) => ctx.updatePlate("AC 456 DE"))).toEqual({ ok: true });
      expect(mockedService.updatePlate).toHaveBeenCalledWith(42, "AC 456 DE");
      expect(getContext().vehicle).toEqual({ ...createMockVehicle(), plate: "AC 456 DE" });
    });

    it("updatePlate should return plateTaken on 409 and keep the plate", async () => {
      await renderOpened();
      mockedService.updatePlate.mockResolvedValue(apiHttpError(409, { code: "plateTaken" }));
      expect(await run((ctx) => ctx.updatePlate("A 123 BCD"))).toEqual({
        ok: false,
        reason: "plateTaken",
      });
      expect(getContext().vehicle?.plate).toBe("AB 123 CD");
    });

    it("deleteVehicle should call the API and keep the vehicle open until enterMyVehicles", async () => {
      await renderOpened();
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      expect(await run((ctx) => ctx.deleteVehicle())).toEqual({ ok: true });
      expect(mockedService.deleteVehicle).toHaveBeenCalledWith(42);
      expect(getContext().vehicle).toEqual(createMockVehicle());
    });

    it("addRecord should add the returned record", async () => {
      await renderOpened();
      mockedService.addRecord.mockResolvedValue(apiOk({ id: 9, ...newRecord }, 201));
      expect(await run((ctx) => ctx.addRecord("req-1", newRecord))).toEqual({ ok: true });
      expect(mockedService.addRecord).toHaveBeenCalledWith(42, "req-1", newRecord);
      expect(getContext().vehicle?.records).toContainEqual({ id: 9, ...newRecord });
      expect(getContext().vehicle?.records).toHaveLength(4);
    });

    it("addRecord should not duplicate a record that is already there", async () => {
      await renderOpened();
      mockedService.addRecord.mockResolvedValue(apiOk({ id: 9, ...newRecord }));
      await run((ctx) => ctx.addRecord("req-1", newRecord));
      await run((ctx) => ctx.addRecord("req-1", newRecord));
      expect(getContext().vehicle?.records).toHaveLength(4);
    });

    it("updateRecord should replace the record by id", async () => {
      await renderOpened();
      mockedService.updateRecord.mockResolvedValue(apiOk({ id: 2, ...newRecord }));
      expect(await run((ctx) => ctx.updateRecord(2, newRecord))).toEqual({ ok: true });
      expect(mockedService.updateRecord).toHaveBeenCalledWith(42, 2, newRecord);
      expect(getContext().vehicle?.records.find((item) => item.id === 2)).toEqual({
        id: 2,
        ...newRecord,
      });
    });

    it("deleteRecord should remove the record", async () => {
      await renderOpened();
      mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
      expect(await run((ctx) => ctx.deleteRecord(2))).toEqual({ ok: true });
      expect(mockedService.deleteRecord).toHaveBeenCalledWith(42, 2);
      expect(getContext().vehicle?.records.map((item) => item.id)).toEqual([1, 3]);
    });
  });

  describe("failures", () => {
    it.each([
      ["without connection", apiNetworkError()],
      ["with a 5xx turned into network", apiNetworkError()],
      ["with another 4xx", apiHttpError(400, { code: "invalidPayload" })],
    ])("should return network %s and keep the state", async (_case, failure) => {
      await renderOpened();
      mockedService.updatePlate.mockResolvedValue(failure as never);
      expect(await run((ctx) => ctx.updatePlate("AC 456 DE"))).toEqual({
        ok: false,
        reason: "network",
      });
      expect(getContext().vehicle).toEqual(createMockVehicle());
    });

    it("should end the session with sessionClosed on 401 sessionClosed", async () => {
      await renderOpened();
      mockedService.deleteRecord.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
      expect(await run((ctx) => ctx.deleteRecord(1))).toEqual({
        ok: false,
        reason: "sessionClosed",
      });
      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBe("sessionClosed");
      expect(getContext().email).toBeNull();
      expect(getContext().vehicles).toEqual([]);
      expect(getContext().vehicle).toBeNull();
    });

    it("should end the session without notice on 401 noSession", async () => {
      await renderOpened();
      mockedService.addRecord.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
      expect(await run((ctx) => ctx.addRecord("req-1", newRecord))).toEqual({
        ok: false,
        reason: "sessionClosed",
      });
      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBeNull();
    });

    it("should return vehicleNotFound on 404 without touching the open vehicle", async () => {
      await renderOpened();
      const notFound = apiHttpError(404, { code: "vehicleNotFound" });
      mockedService.addRecord.mockResolvedValue(notFound as never);
      mockedService.updateRecord.mockResolvedValue(notFound as never);
      mockedService.deleteRecord.mockResolvedValue(notFound as never);
      mockedService.updatePlate.mockResolvedValue(notFound as never);
      const results = await run(async (ctx) => [
        await ctx.addRecord("req-1", newRecord),
        await ctx.updateRecord(2, newRecord),
        await ctx.deleteRecord(2),
        await ctx.updatePlate("AC 456 DE"),
      ]);
      for (const result of results) {
        expect(result).toEqual({ ok: false, reason: "vehicleNotFound" });
      }
      expect(getContext().vehicle).toEqual(createMockVehicle());
    });

    it("should remove the service on 404 serviceNotFound in updateRecord", async () => {
      await renderOpened();
      mockedService.updateRecord.mockResolvedValue(apiHttpError(404, { code: "serviceNotFound" }));
      expect(await run((ctx) => ctx.updateRecord(2, newRecord))).toEqual({
        ok: false,
        reason: "serviceNotFound",
      });
      expect(getContext().vehicle?.records.map((item) => item.id)).toEqual([1, 3]);
    });

    it("should return vehicleNotFound without calling the API when there is no open vehicle", async () => {
      await renderSignedIn();
      const results = await run(async (ctx) => [
        await ctx.updatePlate("AC 456 DE"),
        await ctx.deleteVehicle(),
        await ctx.addRecord("req-1", newRecord),
        await ctx.updateRecord(1, newRecord),
        await ctx.deleteRecord(1),
        await ctx.fetchLatest(),
      ]);
      for (const result of results) {
        expect(result).toEqual({ ok: false, reason: "vehicleNotFound" });
      }
      expect(mockedService.updatePlate).not.toHaveBeenCalled();
      expect(mockedService.deleteVehicle).not.toHaveBeenCalled();
      expect(mockedService.addRecord).not.toHaveBeenCalled();
      expect(mockedService.updateRecord).not.toHaveBeenCalled();
      expect(mockedService.deleteRecord).not.toHaveBeenCalled();
      expect(mockedService.getVehicle).not.toHaveBeenCalled();
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
    });
  });

  describe("fetchLatest", () => {
    it("should replace the open vehicle when it comes without services (R13)", async () => {
      await renderSignedIn();
      mockedService.getVehicle.mockResolvedValueOnce(apiOk(createMockVehicle()));
      await run((ctx) => ctx.openVehicle(42));
      mockedService.getVehicle.mockResolvedValueOnce(
        apiOk({ id: 42, plate: "AB 123 CD", records: [] })
      );
      const result = await run((ctx) => ctx.fetchLatest());
      expect(result).toEqual({ ok: true, vehicle: { id: 42, plate: "AB 123 CD", records: [] } });
      expect(getContext().vehicle).toEqual({ id: 42, plate: "AB 123 CD", records: [] });
    });

    it("should request the open vehicle, never getMe, and not change the state", async () => {
      await renderOpened();
      const latest = {
        ...createMockVehicle(),
        records: [...createMockVehicle().records, { id: 4, ...newRecord }],
      };
      mockedService.getVehicle.mockResolvedValueOnce(apiOk(latest));
      expect(await run((ctx) => ctx.fetchLatest())).toEqual({ ok: true, vehicle: latest });
      expect(mockedService.getVehicle).toHaveBeenCalledWith(42);
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
      expect(getContext().vehicle).toEqual(createMockVehicle());
    });

    it("should return vehicleNotFound on 404", async () => {
      await renderOpened();
      mockedService.getVehicle.mockResolvedValueOnce(
        apiHttpError(404, { code: "vehicleNotFound" })
      );
      expect(await run((ctx) => ctx.fetchLatest())).toEqual({
        ok: false,
        reason: "vehicleNotFound",
      });
      expect(getContext().vehicle).toEqual(createMockVehicle());
    });

    it("should close the session on sessionClosed", async () => {
      await renderOpened();
      mockedService.getVehicle.mockResolvedValueOnce(apiHttpError(401, { code: "sessionClosed" }));
      expect(await run((ctx) => ctx.fetchLatest())).toEqual({
        ok: false,
        reason: "sessionClosed",
      });
      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBe("sessionClosed");
    });

    it("should return network without connection", async () => {
      await renderOpened();
      mockedService.getVehicle.mockResolvedValueOnce(apiNetworkError());
      expect(await run((ctx) => ctx.fetchLatest())).toEqual({ ok: false, reason: "network" });
      expect(getContext().vehicle).toEqual(createMockVehicle());
    });
  });

  describe("endSession", () => {
    it("should clear the state with the notice", async () => {
      await renderOpened();
      act(() => {
        getContext().endSession("accountDeleted");
      });
      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBe("accountDeleted");
      expect(getContext().email).toBeNull();
      expect(getContext().vehicles).toEqual([]);
      expect(getContext().vehicle).toBeNull();
    });
  });

  describe("useGuanteraContext", () => {
    it("should throw outside the Provider", () => {
      jest.spyOn(console, "error").mockImplementation(() => undefined);
      expect(() => render(<Probe />)).toThrow();
    });
  });
});
