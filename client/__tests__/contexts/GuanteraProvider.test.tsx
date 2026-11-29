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

    it("should be signedIn with email and vehicle on 200", async () => {
      await renderSignedIn();
      expect(getContext().email).toBe("ana@mail.com");
      expect(getContext().vehicle).toEqual(createMockVehicle());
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

  describe("actions", () => {
    it("registerPlate should keep the vehicle from the response with no records", async () => {
      await renderSignedIn(createMockMe(null));
      mockedService.registerPlate.mockResolvedValue(apiOk({ id: 7, plate: "AB 123 CD" }));
      expect(await run((ctx) => ctx.registerPlate("AB 123 CD"))).toEqual({ ok: true });
      expect(mockedService.registerPlate).toHaveBeenCalledWith("AB 123 CD");
      expect(getContext().vehicle).toEqual({ id: 7, plate: "AB 123 CD", records: [] });
    });

    it("registerPlate with the same id should keep the records", async () => {
      await renderSignedIn();
      mockedService.registerPlate.mockResolvedValue(apiOk({ id: 42, plate: "AC 456 DE" }));
      await run((ctx) => ctx.registerPlate("AC 456 DE"));
      expect(getContext().vehicle).toEqual({ ...createMockVehicle(), plate: "AC 456 DE" });
    });

    it("updatePlate should change only the plate", async () => {
      await renderSignedIn();
      mockedService.updatePlate.mockResolvedValue(apiOk({ id: 42, plate: "AC 456 DE" }));
      expect(await run((ctx) => ctx.updatePlate("AC 456 DE"))).toEqual({ ok: true });
      expect(mockedService.updatePlate).toHaveBeenCalledWith(42, "AC 456 DE");
      expect(getContext().vehicle).toEqual({ ...createMockVehicle(), plate: "AC 456 DE" });
    });

    it("deleteVehicle should leave the vehicle in null", async () => {
      await renderSignedIn();
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      expect(await run((ctx) => ctx.deleteVehicle())).toEqual({ ok: true });
      expect(mockedService.deleteVehicle).toHaveBeenCalledWith(42);
      expect(getContext().vehicle).toBeNull();
    });

    it("addRecord should add the returned record", async () => {
      await renderSignedIn();
      mockedService.addRecord.mockResolvedValue(apiOk({ id: 9, ...newRecord }, 201));
      expect(await run((ctx) => ctx.addRecord("req-1", newRecord))).toEqual({ ok: true });
      expect(mockedService.addRecord).toHaveBeenCalledWith(42, "req-1", newRecord);
      expect(getContext().vehicle?.records).toContainEqual({ id: 9, ...newRecord });
      expect(getContext().vehicle?.records).toHaveLength(4);
    });

    it("addRecord should not duplicate a record that is already there", async () => {
      await renderSignedIn();
      mockedService.addRecord.mockResolvedValue(apiOk({ id: 9, ...newRecord }));
      await run((ctx) => ctx.addRecord("req-1", newRecord));
      await run((ctx) => ctx.addRecord("req-1", newRecord));
      expect(getContext().vehicle?.records).toHaveLength(4);
    });

    it("updateRecord should replace the record by id", async () => {
      await renderSignedIn();
      mockedService.updateRecord.mockResolvedValue(apiOk({ id: 2, ...newRecord }));
      expect(await run((ctx) => ctx.updateRecord(2, newRecord))).toEqual({ ok: true });
      expect(mockedService.updateRecord).toHaveBeenCalledWith(42, 2, newRecord);
      expect(getContext().vehicle?.records.find((item) => item.id === 2)).toEqual({
        id: 2,
        ...newRecord,
      });
    });

    it("deleteRecord should remove the record", async () => {
      await renderSignedIn();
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
      await renderSignedIn();
      mockedService.updatePlate.mockResolvedValue(failure as never);
      expect(await run((ctx) => ctx.updatePlate("AC 456 DE"))).toEqual({
        ok: false,
        reason: "network",
      });
      expect(getContext().vehicle).toEqual(createMockVehicle());
    });

    it("should end the session with sessionClosed on 401 sessionClosed", async () => {
      await renderSignedIn();
      mockedService.deleteRecord.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
      expect(await run((ctx) => ctx.deleteRecord(1))).toEqual({
        ok: false,
        reason: "sessionClosed",
      });
      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBe("sessionClosed");
      expect(getContext().email).toBeNull();
      expect(getContext().vehicle).toBeNull();
    });

    it("should end the session without notice on 401 noSession", async () => {
      await renderSignedIn();
      mockedService.addRecord.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
      expect(await run((ctx) => ctx.addRecord("req-1", newRecord))).toEqual({
        ok: false,
        reason: "sessionClosed",
      });
      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBeNull();
    });

    it("should leave the vehicle in null on 404 vehicleNotFound", async () => {
      await renderSignedIn();
      mockedService.addRecord.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      expect(await run((ctx) => ctx.addRecord("req-1", newRecord))).toEqual({
        ok: false,
        reason: "vehicleNotFound",
      });
      expect(getContext().vehicle).toBeNull();
    });

    it("should remove the service on 404 serviceNotFound in updateRecord", async () => {
      await renderSignedIn();
      mockedService.updateRecord.mockResolvedValue(apiHttpError(404, { code: "serviceNotFound" }));
      expect(await run((ctx) => ctx.updateRecord(2, newRecord))).toEqual({
        ok: false,
        reason: "serviceNotFound",
      });
      expect(getContext().vehicle?.records.map((item) => item.id)).toEqual([1, 3]);
    });

    it("should return vehicleNotFound without calling the API when there is no vehicle", async () => {
      await renderSignedIn(createMockMe(null));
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
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
    });
  });

  describe("fetchLatest", () => {
    it("should return the latest vehicle without changing the state", async () => {
      await renderSignedIn();
      const latest = {
        ...createMockVehicle(),
        records: [...createMockVehicle().records, { id: 4, ...newRecord }],
      };
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(latest)));
      expect(await run((ctx) => ctx.fetchLatest())).toEqual({ ok: true, vehicle: latest });
      expect(getContext().vehicle).toEqual(createMockVehicle());
    });

    it.each([
      ["no vehicle", null],
      ["another id", { ...createMockVehicle(), id: 43 }],
    ])(
      "should return vehicleNotFound with %s and leave the vehicle in null",
      async (_case, latest) => {
        await renderSignedIn();
        mockedService.getMe.mockResolvedValue(apiOk(createMockMe(latest)));
        expect(await run((ctx) => ctx.fetchLatest())).toEqual({
          ok: false,
          reason: "vehicleNotFound",
        });
        expect(getContext().vehicle).toBeNull();
      }
    );

    it("should close the session on sessionClosed", async () => {
      await renderSignedIn();
      mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
      expect(await run((ctx) => ctx.fetchLatest())).toEqual({
        ok: false,
        reason: "sessionClosed",
      });
      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBe("sessionClosed");
    });

    it("should return network without connection", async () => {
      await renderSignedIn();
      mockedService.getMe.mockResolvedValue(apiNetworkError());
      expect(await run((ctx) => ctx.fetchLatest())).toEqual({ ok: false, reason: "network" });
      expect(getContext().vehicle).toEqual(createMockVehicle());
    });
  });

  describe("endSession", () => {
    it("should clear the state with the notice", async () => {
      await renderSignedIn();
      act(() => {
        getContext().endSession("accountDeleted");
      });
      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBe("accountDeleted");
      expect(getContext().email).toBeNull();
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
