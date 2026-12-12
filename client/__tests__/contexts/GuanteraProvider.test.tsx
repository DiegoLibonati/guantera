import { act, render, screen, waitFor } from "@testing-library/react";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";
import type {
  Me,
  Profile,
  ServiceRecord,
  ServiceRecordData,
  VehicleRecordsPage,
} from "@/types/app";
import type { GuanteraContext } from "@/types/contexts";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockMe,
  createMockRecordsPage,
  createMockVehicle,
  createMockVehicleList,
  createMockVehicleSummaries,
  createMockVehicleSummary,
  createMockVehicleSummaryList,
  deferred,
} from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");
jest.mock("@/services/accountService");

const mockedService = jest.mocked(VehicleService);
const mockedAccounts = jest.mocked(AccountService);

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

const start = <T,>(action: (ctx: GuanteraContext) => Promise<T>): Promise<T> => {
  const started: { promise?: Promise<T> } = {};
  act(() => {
    started.promise = action(getContext());
  });
  if (!started.promise) throw new Error("sin acción");
  return started.promise;
};

const finish = async <T,>(promise: Promise<T>, settle?: () => void): Promise<T> => {
  let result: T | undefined;
  await act(async () => {
    settle?.();
    result = await promise;
  });
  return result as T;
};

const pageOf = (overrides: Partial<VehicleRecordsPage> = {}): VehicleRecordsPage =>
  createMockRecordsPage(undefined, overrides);

const recordOf = (id: number, date: string): ServiceRecord => ({
  id,
  date,
  km: id * 1000,
  workDone: `Service ${id}`,
  costCents: null,
});

const PAGE = pageOf();

const renderOpened = async (page: VehicleRecordsPage = PAGE): Promise<void> => {
  await renderSignedIn();
  mockedService.searchRecords.mockResolvedValueOnce(apiOk(page));
  await run((ctx) => ctx.openVehicle(42));
  mockedService.searchRecords.mockClear();
};

const pendingPage = (): ReturnType<typeof deferred<ApiResult<VehicleRecordsPage>>> => {
  const pending = deferred<ApiResult<VehicleRecordsPage>>();
  mockedService.searchRecords.mockReturnValueOnce(pending.promise);
  return pending;
};

const EMPTY_LIST = { vehicleCount: 0, page: 1, pageCount: 1, vehicles: [] };

const pendingMe = (): ReturnType<typeof deferred<ApiResult<Me>>> => {
  const pending = deferred<ApiResult<Me>>();
  mockedService.getMe.mockReturnValueOnce(pending.promise);
  return pending;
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
      expect(getContext().vehicleList).toEqual(createMockVehicleList(createMockVehicleSummaries()));
      expect(getContext().vehicle).toBeNull();
      expect(getContext().recordsQuery).toBe("");
      expect(getContext().recordsStatus).toBe("ready");
      expect(mockedService.getVehicle).not.toHaveBeenCalled();
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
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
      expect(getContext().vehicleList.vehicles).toEqual(vehicles);
    });

    it("should take the new lastRecord when entering Mis vehículos again (CA22)", async () => {
      await renderSignedIn();
      await run((ctx) => ctx.enterMyVehicles());
      const updated = [
        createMockVehicleSummary({ recordCount: 4, lastRecord: { date: "2026-11-20", km: 50000 } }),
      ];
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(updated)));
      await run((ctx) => ctx.enterMyVehicles());
      expect(getContext().vehicleList.vehicles[0]?.lastRecord).toEqual({
        date: "2026-11-20",
        km: 50000,
      });
    });
  });

  describe("pages of Mis vehículos (US3)", () => {
    const twenty = createMockVehicleSummaryList(20);

    it("should keep page 1 of 2 from the start, with the count of the account (FR-001)", async () => {
      await renderSignedIn(createMockMe(twenty));
      expect(mockedService.getMe).toHaveBeenCalledWith();
      expect(getContext().vehicleList).toEqual({
        vehicleCount: 20,
        page: 1,
        pageCount: 2,
        vehicles: twenty.slice(0, 12),
      });
    });

    it("should keep page 1 after entering Mis vehículos again", async () => {
      await renderSignedIn(createMockMe(twenty));
      await run((ctx) => ctx.enterMyVehicles());
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(twenty)));
      await run((ctx) => ctx.enterMyVehicles());
      expect(getContext().vehicleList).toEqual(createMockVehicleList(twenty));
    });

    it("should ask for page 2 with showVehiclesPage and replace the list", async () => {
      await renderSignedIn(createMockMe(twenty));
      await run((ctx) => ctx.enterMyVehicles());
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(twenty, 2)));
      expect(await run((ctx) => ctx.showVehiclesPage(2))).toEqual({ ok: true });
      expect(mockedService.getMe).toHaveBeenLastCalledWith(2);
      expect(getContext().vehicleList).toEqual(createMockVehicleList(twenty, 2));
      expect(getContext().vehicleList.vehicles).toHaveLength(8);
    });

    it("should return network and keep the list without connection", async () => {
      await renderSignedIn(createMockMe(twenty));
      mockedService.getMe.mockResolvedValueOnce(apiNetworkError());
      expect(await run((ctx) => ctx.showVehiclesPage(2))).toEqual({
        ok: false,
        reason: "network",
      });
      expect(getContext().vehicleList).toEqual(createMockVehicleList(twenty));
      expect(getContext().status).toBe("signedIn");
    });

    it("should end the session with the notice on sessionClosed", async () => {
      await renderSignedIn(createMockMe(twenty));
      mockedService.getMe.mockResolvedValueOnce(apiHttpError(401, { code: "sessionClosed" }));
      expect(await run((ctx) => ctx.showVehiclesPage(2))).toEqual({
        ok: false,
        reason: "sessionClosed",
      });
      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBe("sessionClosed");
    });

    it("should discard a page that arrives after another page was asked for (research R6)", async () => {
      const thirty = createMockVehicleSummaryList(30);
      await renderSignedIn(createMockMe(thirty));
      const pending = pendingMe();
      const second = start((ctx) => ctx.showVehiclesPage(2));
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(thirty, 3)));
      await run((ctx) => ctx.showVehiclesPage(3));
      expect(
        await finish(second, () => {
          pending.resolve(apiOk(createMockMe(thirty, 2)));
        })
      ).toEqual({ ok: true });
      expect(getContext().vehicleList.page).toBe(3);
    });

    it("should discard a page that arrives after entering Mis vehículos again", async () => {
      await renderSignedIn(createMockMe(twenty));
      await run((ctx) => ctx.enterMyVehicles());
      const pending = pendingMe();
      const second = start((ctx) => ctx.showVehiclesPage(2));
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(twenty)));
      await run((ctx) => ctx.enterMyVehicles());
      expect(
        await finish(second, () => {
          pending.resolve(apiOk(createMockMe(twenty, 2)));
        })
      ).toEqual({ ok: true });
      expect(getContext().vehicleList).toEqual(createMockVehicleList(twenty));
    });

    it("should discard a failure that arrives after another page was asked for", async () => {
      await renderSignedIn(createMockMe(twenty));
      const pending = pendingMe();
      const second = start((ctx) => ctx.showVehiclesPage(2));
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(twenty)));
      await run((ctx) => ctx.showVehiclesPage(1));
      expect(
        await finish(second, () => {
          pending.resolve(apiNetworkError());
        })
      ).toEqual({ ok: true });
    });

    it("should discard a list from enterMyVehicles that arrives after a page was asked for", async () => {
      await renderSignedIn(createMockMe(twenty));
      await run((ctx) => ctx.enterMyVehicles());
      const pending = pendingMe();
      const entering = start((ctx) => ctx.enterMyVehicles());
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(twenty, 2)));
      await run((ctx) => ctx.showVehiclesPage(2));
      expect(
        await finish(entering, () => {
          pending.resolve(apiOk(createMockMe(twenty)));
        })
      ).toEqual({ ok: true });
      expect(getContext().vehicleList.page).toBe(2);
    });

    it("should discard a page that arrives after the session ended", async () => {
      await renderSignedIn(createMockMe(twenty));
      const pending = pendingMe();
      const second = start((ctx) => ctx.showVehiclesPage(2));
      act(() => {
        getContext().endSession(null);
      });
      expect(
        await finish(second, () => {
          pending.resolve(apiOk(createMockMe(twenty, 2)));
        })
      ).toEqual({ ok: true });
      expect(getContext().vehicleList).toEqual(EMPTY_LIST);
      expect(getContext().status).toBe("signedOut");
    });
  });

  describe("enterMyVehicles", () => {
    it("should use the list from the start the first time without another request (RN4)", async () => {
      await renderSignedIn();
      expect(await run((ctx) => ctx.enterMyVehicles())).toEqual({ ok: true });
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
      expect(getContext().vehicleList).toEqual(createMockVehicleList(createMockVehicleSummaries()));
    });

    it("should request the list again on the second entry and update it (FR-014)", async () => {
      await renderSignedIn();
      await run((ctx) => ctx.enterMyVehicles());
      const latest = [createMockVehicleSummary({ recordCount: 4 })];
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(latest)));
      expect(await run((ctx) => ctx.enterMyVehicles())).toEqual({ ok: true });
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
      expect(mockedService.getMe).toHaveBeenLastCalledWith();
      expect(getContext().vehicleList).toEqual(createMockVehicleList(latest));
    });

    it("should request the list after discardFreshList", async () => {
      await renderSignedIn();
      act(() => {
        getContext().discardFreshList();
      });
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe([])));
      expect(await run((ctx) => ctx.enterMyVehicles())).toEqual({ ok: true });
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
      expect(getContext().vehicleList).toEqual(EMPTY_LIST);
    });

    it("should forget the open vehicle and its search", async () => {
      await renderOpened(pageOf({ year: 2026 }));
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(pageOf({ year: 2026 })));
      await run((ctx) => ctx.searchRecords("aceite", 2026));
      await run((ctx) => ctx.enterMyVehicles());
      expect(getContext().vehicle).toBeNull();
      expect(getContext().recordsQuery).toBe("");
      expect(getContext().recordsStatus).toBe("ready");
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

  describe("openVehicle (page 1 of the services)", () => {
    it("should ask for page 1 without search nor year and leave the page open", async () => {
      await renderSignedIn();
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(PAGE));
      expect(await run((ctx) => ctx.openVehicle(42))).toEqual({ ok: true });
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
        page: 1,
        query: "",
        year: null,
      });
      expect(mockedService.getVehicle).not.toHaveBeenCalled();
      expect(getContext().vehicle).toEqual(PAGE);
      expect(getContext().recordsQuery).toBe("");
      expect(getContext().recordsStatus).toBe("ready");
    });

    it("should not request anything when that vehicle is already open", async () => {
      await renderOpened();
      expect(await run((ctx) => ctx.openVehicle(42))).toEqual({ ok: true });
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
    });

    it("should not request anything for the vehicle just added", async () => {
      await renderSignedIn();
      mockedService.addVehicle.mockResolvedValue(apiOk({ id: 7, plate: "AC 456 DE" }, 201));
      await run((ctx) => ctx.addVehicle("req-1", "AC 456 DE"));
      expect(await run((ctx) => ctx.openVehicle(7))).toEqual({ ok: true });
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
    });

    it("should not show the loading state while it opens", async () => {
      await renderSignedIn();
      const pending = pendingPage();
      const opening = start((ctx) => ctx.openVehicle(42));
      expect(getContext().recordsStatus).toBe("ready");
      await finish(opening, () => {
        pending.resolve(apiOk(PAGE));
      });
      expect(getContext().vehicle).toEqual(PAGE);
    });

    it("should return vehicleNotFound on 404 without changing the state", async () => {
      await renderOpened();
      mockedService.searchRecords.mockResolvedValueOnce(
        apiHttpError(404, { code: "vehicleNotFound" })
      );
      expect(await run((ctx) => ctx.openVehicle(57))).toEqual({
        ok: false,
        reason: "vehicleNotFound",
      });
      expect(getContext().vehicle).toEqual(PAGE);
      expect(getContext().recordsStatus).toBe("ready");
    });

    it("should return network without connection and stay without vehicle", async () => {
      await renderSignedIn();
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      expect(await run((ctx) => ctx.openVehicle(42))).toEqual({ ok: false, reason: "network" });
      expect(getContext().vehicle).toBeNull();
      expect(getContext().recordsStatus).toBe("ready");
    });

    it("should not fill the vehicle with a response that arrives after enterMyVehicles (R6)", async () => {
      await renderSignedIn();
      await run((ctx) => ctx.enterMyVehicles());
      const pending = pendingPage();
      const opening = start((ctx) => ctx.openVehicle(42));
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe()));
      await run((ctx) => ctx.enterMyVehicles());
      expect(
        await finish(opening, () => {
          pending.resolve(apiOk(PAGE));
        })
      ).toEqual({ ok: true });
      expect(getContext().vehicle).toBeNull();
    });
  });

  describe("changeRecordsPage", () => {
    it("should ask for that page with the search and the year that are shown", async () => {
      await renderOpened(pageOf({ year: 2026, pageCount: 3 }));
      mockedService.searchRecords.mockResolvedValueOnce(
        apiOk(pageOf({ year: 2026, pageCount: 3 }))
      );
      await run((ctx) => ctx.searchRecords("aceite", 2026));
      mockedService.searchRecords.mockResolvedValueOnce(
        apiOk(pageOf({ year: 2026, page: 2, pageCount: 3 }))
      );
      expect(await run((ctx) => ctx.changeRecordsPage(2))).toEqual({ ok: true });
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 2,
        query: "aceite",
        year: 2026,
      });
    });

    it("should be loading with the same page while it waits, and ready with the new one", async () => {
      await renderOpened(pageOf({ pageCount: 4 }));
      const pending = pendingPage();
      const changing = start((ctx) => ctx.changeRecordsPage(2));
      expect(getContext().recordsStatus).toBe("loading");
      expect(getContext().vehicle).toEqual(pageOf({ pageCount: 4 }));
      const second = pageOf({ page: 2, pageCount: 4 });
      expect(
        await finish(changing, () => {
          pending.resolve(apiOk(second));
        })
      ).toEqual({ ok: true });
      expect(getContext().recordsStatus).toBe("ready");
      expect(getContext().vehicle).toEqual(second);
    });

    it("should be error with the same page and return network without connection", async () => {
      await renderOpened(pageOf({ pageCount: 4 }));
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      expect(await run((ctx) => ctx.changeRecordsPage(2))).toEqual({
        ok: false,
        reason: "network",
      });
      expect(getContext().recordsStatus).toBe("error");
      expect(getContext().vehicle).toEqual(pageOf({ pageCount: 4 }));
    });

    it("should return vehicleNotFound and go back to ready", async () => {
      await renderOpened(pageOf({ pageCount: 4 }));
      mockedService.searchRecords.mockResolvedValueOnce(
        apiHttpError(404, { code: "vehicleNotFound" })
      );
      expect(await run((ctx) => ctx.changeRecordsPage(2))).toEqual({
        ok: false,
        reason: "vehicleNotFound",
      });
      expect(getContext().recordsStatus).toBe("ready");
    });

    it("should end the session with the notice on sessionClosed", async () => {
      await renderOpened(pageOf({ pageCount: 4 }));
      mockedService.searchRecords.mockResolvedValueOnce(
        apiHttpError(401, { code: "sessionClosed" })
      );
      expect(await run((ctx) => ctx.changeRecordsPage(2))).toEqual({
        ok: false,
        reason: "sessionClosed",
      });
      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBe("sessionClosed");
      expect(getContext().vehicle).toBeNull();
      expect(getContext().recordsStatus).toBe("ready");
    });
  });

  describe("searchRecords", () => {
    it("should ask for page 1 with that search and that year", async () => {
      await renderOpened(pageOf({ page: 3, pageCount: 4 }));
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(pageOf({ year: 2019 })));
      expect(await run((ctx) => ctx.searchRecords("aceite", 2019))).toEqual({ ok: true });
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
        page: 1,
        query: "aceite",
        year: 2019,
      });
    });

    it("should change recordsQuery only when the response arrives", async () => {
      await renderOpened();
      const pending = pendingPage();
      const searching = start((ctx) => ctx.searchRecords("aceite", null));
      expect(getContext().recordsQuery).toBe("");
      expect(getContext().recordsStatus).toBe("loading");
      await finish(searching, () => {
        pending.resolve(apiOk(pageOf({ matchCount: 1 })));
      });
      expect(getContext().recordsQuery).toBe("aceite");
      expect(getContext().vehicle).toEqual(pageOf({ matchCount: 1 }));
    });

    it("should discard an older response that arrives after a newer one (R6)", async () => {
      await renderOpened();
      const first = pendingPage();
      const second = pendingPage();
      const older = start((ctx) => ctx.searchRecords("ace", null));
      const newer = start((ctx) => ctx.searchRecords("aceite", null));
      await finish(newer, () => {
        second.resolve(apiOk(pageOf({ matchCount: 2 })));
      });
      expect(
        await finish(older, () => {
          first.resolve(apiOk(pageOf({ matchCount: 3 })));
        })
      ).toEqual({ ok: true });
      expect(getContext().vehicle).toEqual(pageOf({ matchCount: 2 }));
      expect(getContext().recordsQuery).toBe("aceite");
      expect(getContext().recordsStatus).toBe("ready");
    });

    it("should discard an older failure that arrives after a newer response", async () => {
      await renderOpened();
      const first = pendingPage();
      const second = pendingPage();
      const older = start((ctx) => ctx.searchRecords("ace", null));
      const newer = start((ctx) => ctx.searchRecords("aceite", null));
      await finish(newer, () => {
        second.resolve(apiOk(pageOf({ matchCount: 2 })));
      });
      expect(
        await finish(older, () => {
          first.resolve(apiNetworkError());
        })
      ).toEqual({ ok: true });
      expect(getContext().recordsStatus).toBe("ready");
    });
  });

  describe("retryRecords", () => {
    it("should repeat the last view asked for, also when it failed", async () => {
      await renderOpened(pageOf({ year: 2026, pageCount: 4 }));
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      await run((ctx) => ctx.changeRecordsPage(3));
      const pending = pendingPage();
      const retrying = start((ctx) => ctx.retryRecords());
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 3,
        query: "",
        year: 2026,
      });
      expect(getContext().recordsStatus).toBe("loading");
      const third = pageOf({ year: 2026, page: 3, pageCount: 4 });
      expect(
        await finish(retrying, () => {
          pending.resolve(apiOk(third));
        })
      ).toEqual({ ok: true });
      expect(getContext().vehicle).toEqual(third);
      expect(getContext().recordsStatus).toBe("ready");
    });

    it("should repeat a search that failed with its page and its year (T064)", async () => {
      await renderOpened(pageOf({ pageCount: 4 }));
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      expect(await run((ctx) => ctx.searchRecords("aceite", 2019))).toEqual({
        ok: false,
        reason: "network",
      });
      expect(getContext().recordsStatus).toBe("error");
      const found = pageOf({ year: 2019, matchCount: 2 });
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(found));
      expect(await run((ctx) => ctx.retryRecords())).toEqual({ ok: true });
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 1,
        query: "aceite",
        year: 2019,
      });
      expect(getContext().vehicle).toEqual(found);
      expect(getContext().recordsQuery).toBe("aceite");
    });

    it("should return vehicleNotFound when the vehicle was deleted (CL9)", async () => {
      await renderOpened(pageOf({ pageCount: 4 }));
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      await run((ctx) => ctx.changeRecordsPage(2));
      mockedService.searchRecords.mockResolvedValueOnce(
        apiHttpError(404, { code: "vehicleNotFound" })
      );
      expect(await run((ctx) => ctx.retryRecords())).toEqual({
        ok: false,
        reason: "vehicleNotFound",
      });
    });

    it("should be error again when it fails again", async () => {
      await renderOpened(pageOf({ pageCount: 4 }));
      mockedService.searchRecords.mockResolvedValue(apiNetworkError());
      await run((ctx) => ctx.changeRecordsPage(2));
      expect(await run((ctx) => ctx.retryRecords())).toEqual({ ok: false, reason: "network" });
      expect(getContext().recordsStatus).toBe("error");
    });
  });

  describe("getRecord", () => {
    it("should ask for the service of the open vehicle and return it", async () => {
      await renderOpened();
      const record = recordOf(7, "2019-05-02");
      mockedService.getRecord.mockResolvedValueOnce(apiOk(record));
      expect(await run((ctx) => ctx.getRecord(7))).toEqual({ ok: true, record });
      expect(mockedService.getRecord).toHaveBeenCalledWith(42, 7);
      expect(getContext().vehicle).toEqual(PAGE);
    });

    it.each([
      ["serviceNotFound", apiHttpError(404, { code: "serviceNotFound" })],
      ["vehicleNotFound", apiHttpError(404, { code: "vehicleNotFound" })],
      ["network", apiNetworkError()],
      ["network", apiHttpError(400, { code: "invalidPayload" })],
    ])("should return %s", async (reason, failure) => {
      await renderOpened();
      mockedService.getRecord.mockResolvedValueOnce(failure as never);
      expect(await run((ctx) => ctx.getRecord(7))).toEqual({ ok: false, reason });
    });

    it("should end the session on sessionClosed", async () => {
      await renderOpened();
      mockedService.getRecord.mockResolvedValueOnce(apiHttpError(401, { code: "sessionClosed" }));
      expect(await run((ctx) => ctx.getRecord(7))).toEqual({
        ok: false,
        reason: "sessionClosed",
      });
      expect(getContext().status).toBe("signedOut");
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
        expect(getContext().vehicle).toEqual({
          id: 7,
          plate: "AC 456 DE",
          recordCount: 0,
          lastRecord: null,
          currentMileage: null,
          years: [],
          year: null,
          matchCount: 0,
          page: 1,
          pageCount: 1,
          records: [],
        });
        expect(getContext().recordsQuery).toBe("");
        expect(getContext().recordsStatus).toBe("ready");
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

    it("should leave the new vehicle without current mileage (R13 of v9)", async () => {
      await renderSignedIn();
      mockedService.addVehicle.mockResolvedValue(apiOk({ id: 7, plate: "AC 456 DE" }, 201));
      await run((ctx) => ctx.addVehicle("req-1", "AC 456 DE"));
      expect(getContext().vehicle?.currentMileage).toBeNull();
    });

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
    it("updatePlate should change only the plate, without asking for the page", async () => {
      await renderOpened();
      mockedService.updatePlate.mockResolvedValue(apiOk({ id: 42, plate: "AC 456 DE" }));
      expect(await run((ctx) => ctx.updatePlate("AC 456 DE"))).toEqual({ ok: true });
      expect(mockedService.updatePlate).toHaveBeenCalledWith(42, "AC 456 DE");
      expect(getContext().vehicle).toEqual({ ...PAGE, plate: "AC 456 DE" });
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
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
      expect(getContext().vehicle).toEqual(PAGE);
    });
  });

  describe("updateMileage (R13 of v9)", () => {
    it("should change only the current mileage with the response, without asking for the view nor the list", async () => {
      await renderOpened();
      const saved = { km: 52300, date: "2026-12-08" };
      mockedService.updateMileage.mockResolvedValue(apiOk(saved));
      expect(await run((ctx) => ctx.updateMileage(52300, "2026-12-08"))).toEqual({ ok: true });
      expect(mockedService.updateMileage).toHaveBeenCalledWith(42, 52300, "2026-12-08");
      expect(getContext().vehicle).toEqual({ ...PAGE, currentMileage: saved });
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
      expect(mockedService.getVehicle).not.toHaveBeenCalled();
    });

    it("should keep what the server saved, even if it is lower than before (CL1)", async () => {
      await renderOpened(pageOf({ currentMileage: { km: 52300, date: "2026-12-08" } }));
      mockedService.updateMileage.mockResolvedValue(apiOk({ km: 40000, date: "2026-12-09" }));
      await run((ctx) => ctx.updateMileage(40000, "2026-12-09"));
      expect(getContext().vehicle?.currentMileage).toEqual({ km: 40000, date: "2026-12-09" });
    });

    it("should return vehicleNotFound on 404 and keep the open vehicle", async () => {
      await renderOpened();
      mockedService.updateMileage.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      expect(await run((ctx) => ctx.updateMileage(52300, "2026-12-08"))).toEqual({
        ok: false,
        reason: "vehicleNotFound",
      });
      expect(getContext().vehicle).toEqual(PAGE);
    });

    it("should end the session with sessionClosed on 401 sessionClosed", async () => {
      await renderOpened();
      mockedService.updateMileage.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
      expect(await run((ctx) => ctx.updateMileage(52300, "2026-12-08"))).toEqual({
        ok: false,
        reason: "sessionClosed",
      });
      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBe("sessionClosed");
    });

    it.each([
      ["without connection", apiNetworkError()],
      ["with invalidPayload", apiHttpError(400, { code: "invalidPayload" })],
    ])("should return network %s and keep the state", async (_case, failure) => {
      await renderOpened();
      mockedService.updateMileage.mockResolvedValue(failure as never);
      expect(await run((ctx) => ctx.updateMileage(52300, "2026-12-08"))).toEqual({
        ok: false,
        reason: "network",
      });
      expect(getContext().vehicle).toEqual(PAGE);
    });

    it("should return vehicleNotFound without calling the service when there is no open vehicle", async () => {
      await renderSignedIn();
      expect(await run((ctx) => ctx.updateMileage(52300, "2026-12-08"))).toEqual({
        ok: false,
        reason: "vehicleNotFound",
      });
      expect(mockedService.updateMileage).not.toHaveBeenCalled();
    });
  });

  describe("writes with the page up to date (R7)", () => {
    const writes = [
      [
        "addRecord",
        (ctx: GuanteraContext): Promise<unknown> => ctx.addRecord("req-1", newRecord),
        (): void => {
          mockedService.addRecord.mockResolvedValue(apiOk({ id: 9, ...newRecord }, 201));
        },
      ],
      [
        "updateRecord",
        (ctx: GuanteraContext): Promise<unknown> => ctx.updateRecord(2, newRecord),
        (): void => {
          mockedService.updateRecord.mockResolvedValue(apiOk({ id: 2, ...newRecord }));
        },
      ],
      [
        "deleteRecord",
        (ctx: GuanteraContext): Promise<unknown> => ctx.deleteRecord(2),
        (): void => {
          mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
        },
      ],
    ] as const;

    it("addRecord, updateRecord and deleteRecord should call the API with the open vehicle", async () => {
      await renderOpened();
      mockedService.addRecord.mockResolvedValue(apiOk({ id: 9, ...newRecord }, 201));
      mockedService.updateRecord.mockResolvedValue(apiOk({ id: 2, ...newRecord }));
      mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
      mockedService.searchRecords.mockResolvedValue(apiOk(PAGE));
      await run((ctx) => ctx.addRecord("req-1", newRecord));
      await run((ctx) => ctx.updateRecord(2, newRecord));
      await run((ctx) => ctx.deleteRecord(2));
      expect(mockedService.addRecord).toHaveBeenCalledWith(42, "req-1", newRecord);
      expect(mockedService.updateRecord).toHaveBeenCalledWith(42, 2, newRecord);
      expect(mockedService.deleteRecord).toHaveBeenCalledWith(42, 2);
    });

    it.each(writes)(
      "%s should ask for the view that is shown and return ok only when the page arrives, without loading",
      async (_name, write, succeed) => {
        await renderOpened(pageOf({ year: 2026, page: 2, pageCount: 3 }));
        mockedService.searchRecords.mockResolvedValueOnce(
          apiOk(pageOf({ year: 2026, page: 2, pageCount: 3 }))
        );
        await run((ctx) => ctx.searchRecords("aceite", 2026));
        mockedService.searchRecords.mockClear();
        succeed();
        const pending = pendingPage();
        let settled = false;
        const writing = start(write).then((result) => {
          settled = true;
          return result;
        });
        await waitFor(() => {
          expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
        });
        expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
          page: 2,
          query: "aceite",
          year: 2026,
        });
        expect(settled).toBe(false);
        expect(getContext().recordsStatus).toBe("ready");
        const latest = pageOf({ year: 2026, page: 2, pageCount: 3, matchCount: 21 });
        expect(
          await finish(writing, () => {
            pending.resolve(apiOk(latest));
          })
        ).toEqual({ ok: true });
        expect(getContext().vehicle).toEqual(latest);
        expect(getContext().recordsStatus).toBe("ready");
      }
    );

    it.each(writes)(
      "%s should not ask for the page when the change fails",
      async (_name, write) => {
        await renderOpened();
        mockedService.addRecord.mockResolvedValue(apiNetworkError());
        mockedService.updateRecord.mockResolvedValue(apiNetworkError());
        mockedService.deleteRecord.mockResolvedValue(apiNetworkError());
        expect(await run(write)).toEqual({ ok: false, reason: "network" });
        expect(mockedService.searchRecords).not.toHaveBeenCalled();
        expect(getContext().vehicle).toEqual(PAGE);
      }
    );

    it("should ask for the view shown and not the last one asked for", async () => {
      await renderOpened(pageOf({ pageCount: 4 }));
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      await run((ctx) => ctx.changeRecordsPage(2));
      mockedService.addRecord.mockResolvedValue(apiOk({ id: 9, ...newRecord }, 201));
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(pageOf({ pageCount: 4 })));
      expect(await run((ctx) => ctx.addRecord("req-1", newRecord))).toEqual({ ok: true });
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 1,
        query: "",
        year: null,
      });
      expect(getContext().recordsStatus).toBe("ready");
    });

    it("should stay on page 3 after the page 4 of 31 services lost its only service (RN5, RN6)", async () => {
      const page4 = pageOf({ recordCount: 31, matchCount: 31, page: 4, pageCount: 4 });
      const page3 = pageOf({ recordCount: 30, matchCount: 30, page: 3, pageCount: 3 });
      await renderOpened(pageOf({ recordCount: 31, matchCount: 31, pageCount: 4 }));
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(page4));
      await run((ctx) => ctx.changeRecordsPage(4));
      mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(page3));
      await run((ctx) => ctx.deleteRecord(31));
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 4,
        query: "",
        year: null,
      });
      expect(getContext().vehicle).toEqual(page3);
      mockedService.addRecord.mockResolvedValue(apiOk({ id: 32, ...newRecord }, 201));
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(page3));
      await run((ctx) => ctx.addRecord("req-2", newRecord));
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 3,
        query: "",
        year: null,
      });
    });

    it.each(writes)(
      "%s should return network and keep the screen when the change works but the page does not arrive",
      async (_name, write, succeed) => {
        await renderOpened(pageOf({ page: 2, pageCount: 3 }));
        succeed();
        mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
        expect(await run(write)).toEqual({ ok: false, reason: "network" });
        expect(getContext().vehicle).toEqual(pageOf({ page: 2, pageCount: 3 }));
        expect(getContext().recordsStatus).toBe("ready");
      }
    );

    it.each(writes)(
      "%s should return vehicleNotFound when the page says so after the change",
      async (_name, write, succeed) => {
        await renderOpened();
        succeed();
        mockedService.searchRecords.mockResolvedValueOnce(
          apiHttpError(404, { code: "vehicleNotFound" })
        );
        expect(await run(write)).toEqual({ ok: false, reason: "vehicleNotFound" });
        expect(getContext().vehicle).toEqual(PAGE);
        expect(getContext().recordsStatus).toBe("ready");
      }
    );

    it.each(writes)(
      "%s should end the session when the page answers sessionClosed after the change",
      async (_name, write, succeed) => {
        await renderOpened();
        succeed();
        mockedService.searchRecords.mockResolvedValueOnce(
          apiHttpError(401, { code: "sessionClosed" })
        );
        expect(await run(write)).toEqual({ ok: false, reason: "sessionClosed" });
        expect(getContext().status).toBe("signedOut");
      }
    );

    it("should return serviceNotFound in updateRecord also when the page after it does not arrive", async () => {
      await renderOpened();
      mockedService.updateRecord.mockResolvedValue(apiHttpError(404, { code: "serviceNotFound" }));
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      expect(await run((ctx) => ctx.updateRecord(2, newRecord))).toEqual({
        ok: false,
        reason: "serviceNotFound",
      });
      expect(getContext().vehicle).toEqual(PAGE);
    });

    it("should return vehicleNotFound in updateRecord when the page after serviceNotFound says so", async () => {
      await renderOpened();
      mockedService.updateRecord.mockResolvedValue(apiHttpError(404, { code: "serviceNotFound" }));
      mockedService.searchRecords.mockResolvedValueOnce(
        apiHttpError(404, { code: "vehicleNotFound" })
      );
      expect(await run((ctx) => ctx.updateRecord(2, newRecord))).toEqual({
        ok: false,
        reason: "vehicleNotFound",
      });
    });

    it.each(["before", "after"])(
      "should show only the page of a save that ends while a search arrives %s it (research R6)",
      async (order) => {
        await renderOpened(pageOf({ pageCount: 4 }));
        const search = pendingPage();
        const searching = start((ctx) => ctx.searchRecords("aceite", null));
        mockedService.addRecord.mockResolvedValue(apiOk({ id: 9, ...newRecord }, 201));
        const saved = pageOf({ recordCount: 4, matchCount: 4 });
        const refresh = pendingPage();
        const adding = start((ctx) => ctx.addRecord("req-1", newRecord));
        await waitFor(() => {
          expect(mockedService.searchRecords).toHaveBeenCalledTimes(2);
        });
        const searched = pageOf({ matchCount: 1, records: [PAGE.records[0]!] });
        if (order === "before") {
          expect(
            await finish(searching, () => {
              search.resolve(apiOk(searched));
            })
          ).toEqual({
            ok: true,
          });
          expect(
            await finish(adding, () => {
              refresh.resolve(apiOk(saved));
            })
          ).toEqual({ ok: true });
        } else {
          expect(
            await finish(adding, () => {
              refresh.resolve(apiOk(saved));
            })
          ).toEqual({ ok: true });
          expect(
            await finish(searching, () => {
              search.resolve(apiOk(searched));
            })
          ).toEqual({
            ok: true,
          });
        }
        expect(getContext().vehicle).toEqual(saved);
        expect(getContext().recordsStatus).toBe("ready");
      }
    );

    it("should ask without a year after the year chosen lost its last service (CL10)", async () => {
      await renderOpened(pageOf({ year: 2019 }));
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(pageOf({ year: 2019 })));
      await run((ctx) => ctx.searchRecords("", 2019));
      mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(pageOf({ year: null })));
      await run((ctx) => ctx.deleteRecord(2));
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 1,
        query: "",
        year: 2019,
      });
      mockedService.updateRecord.mockResolvedValue(apiOk({ id: 1, ...newRecord }));
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(pageOf({ year: null })));
      await run((ctx) => ctx.updateRecord(1, newRecord));
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 1,
        query: "",
        year: null,
      });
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
      expect(getContext().vehicle).toEqual(PAGE);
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
      expect(getContext().vehicleList).toEqual(EMPTY_LIST);
      expect(getContext().vehicle).toBeNull();
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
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
      expect(getContext().vehicle).toEqual(PAGE);
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
    });

    it("should ask for the view shown before returning serviceNotFound in updateRecord, so the list no longer shows it", async () => {
      await renderOpened();
      mockedService.updateRecord.mockResolvedValue(apiHttpError(404, { code: "serviceNotFound" }));
      const without = createMockRecordsPage(PAGE.records.filter((record) => record.id !== 2));
      const pending = pendingPage();
      let settled = false;
      const updating = start((ctx) => ctx.updateRecord(2, newRecord)).then((result) => {
        settled = true;
        return result;
      });
      await waitFor(() => {
        expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
          page: 1,
          query: "",
          year: null,
        });
      });
      expect(settled).toBe(false);
      expect(
        await finish(updating, () => {
          pending.resolve(apiOk(without));
        })
      ).toEqual({ ok: false, reason: "serviceNotFound" });
      expect(getContext().vehicle?.records.map((record) => record.id)).toEqual([1, 3]);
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
        await ctx.changeRecordsPage(2),
        await ctx.searchRecords("aceite", null),
        await ctx.retryRecords(),
        await ctx.getRecord(1),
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
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
      expect(mockedService.getRecord).not.toHaveBeenCalled();
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
    });
  });

  describe("fetchLatest", () => {
    it("should leave the open vehicle as an empty page when it comes without services (R13)", async () => {
      await renderOpened(pageOf({ pageCount: 2 }));
      mockedService.getVehicle.mockResolvedValueOnce(
        apiOk({ id: 42, plate: "AB 123 CD", currentMileage: null, records: [] })
      );
      const result = await run((ctx) => ctx.fetchLatest());
      expect(result).toEqual({
        ok: true,
        vehicle: { id: 42, plate: "AB 123 CD", currentMileage: null, records: [] },
      });
      expect(getContext().vehicle).toEqual({
        id: 42,
        plate: "AB 123 CD",
        recordCount: 0,
        lastRecord: null,
        currentMileage: null,
        years: [],
        year: null,
        matchCount: 0,
        page: 1,
        pageCount: 1,
        records: [],
      });
      expect(getContext().recordsStatus).toBe("ready");
    });

    it("should keep the current mileage of the response in the empty page (R13 of v9)", async () => {
      await renderOpened();
      const mileage = { km: 52300, date: "2026-12-08" };
      mockedService.getVehicle.mockResolvedValueOnce(
        apiOk({ id: 42, plate: "AB 123 CD", currentMileage: mileage, records: [] })
      );
      await run((ctx) => ctx.fetchLatest());
      expect(getContext().vehicle?.currentMileage).toEqual(mileage);
      expect(getContext().vehicle?.records).toEqual([]);
    });

    it("should request the open vehicle with getVehicle, never getMe nor the page, and not change the state", async () => {
      await renderOpened();
      const latest = {
        ...createMockVehicle(),
        records: [...createMockVehicle().records, { id: 4, ...newRecord }],
      };
      mockedService.getVehicle.mockResolvedValueOnce(apiOk(latest));
      expect(await run((ctx) => ctx.fetchLatest())).toEqual({ ok: true, vehicle: latest });
      expect(mockedService.getVehicle).toHaveBeenCalledWith(42);
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
      expect(getContext().vehicle).toEqual(PAGE);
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
      expect(getContext().vehicle).toEqual(PAGE);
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
      expect(getContext().vehicle).toEqual(PAGE);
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
      expect(getContext().vehicleList).toEqual(EMPTY_LIST);
      expect(getContext().vehicle).toBeNull();
      expect(getContext().recordsQuery).toBe("");
      expect(getContext().recordsStatus).toBe("ready");
    });

    it("should discard a page that arrives after the session ended", async () => {
      await renderOpened(pageOf({ pageCount: 4 }));
      const pending = pendingPage();
      const changing = start((ctx) => ctx.changeRecordsPage(2));
      act(() => {
        getContext().endSession(null);
      });
      expect(
        await finish(changing, () => {
          pending.resolve(apiOk(pageOf({ page: 2, pageCount: 4 })));
        })
      ).toEqual({ ok: true });
      expect(getContext().vehicle).toBeNull();
      expect(getContext().recordsStatus).toBe("ready");
    });
  });

  describe("views from the address (cambio del 2026-12-02, RN4)", () => {
    const twenty = createMockVehicleSummaryList(20);

    it("should open the page and the year of the address", async () => {
      await renderSignedIn();
      const page3 = pageOf({ page: 3, pageCount: 4, year: 2024 });
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(page3));
      expect(await run((ctx) => ctx.openVehicle(42, { page: 3, year: 2024 }))).toEqual({
        ok: true,
      });
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
        page: 3,
        query: "",
        year: 2024,
      });
      expect(getContext().vehicle).toEqual(page3);
      expect(getContext().recordsStatus).toBe("ready");
    });

    it("should ask for the page of the address instead of using the first list", async () => {
      await renderSignedIn(createMockMe(twenty));
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(twenty, 2)));
      expect(await run((ctx) => ctx.enterMyVehicles(2))).toEqual({ ok: true });
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
      expect(mockedService.getMe).toHaveBeenLastCalledWith(2);
      expect(getContext().vehicleList).toEqual(createMockVehicleList(twenty, 2));
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(twenty)));
      await run((ctx) => ctx.enterMyVehicles());
      expect(mockedService.getMe).toHaveBeenCalledTimes(3);
      expect(mockedService.getMe).toHaveBeenLastCalledWith();
    });

    it("should use the first list for page 1 of the address", async () => {
      await renderSignedIn(createMockMe(twenty));
      expect(await run((ctx) => ctx.enterMyVehicles(1))).toEqual({ ok: true });
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
      expect(getContext().vehicleList).toEqual(createMockVehicleList(twenty));
    });

    it("should show a view with the loading state and keep its search", async () => {
      await renderOpened(pageOf({ pageCount: 4 }));
      const pending = pendingPage();
      const showing = start((ctx) => ctx.showRecords({ page: 2, query: "aceite", year: 2024 }));
      expect(getContext().recordsStatus).toBe("loading");
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
        page: 2,
        query: "aceite",
        year: 2024,
      });
      const page2 = pageOf({ page: 2, pageCount: 2, year: 2024 });
      expect(
        await finish(showing, () => {
          pending.resolve(apiOk(page2));
        })
      ).toEqual({ ok: true });
      expect(getContext().vehicle).toEqual(page2);
      expect(getContext().recordsQuery).toBe("aceite");
      expect(getContext().recordsStatus).toBe("ready");
    });

    it("should ask for the same view with retryRecords after a view fails", async () => {
      await renderOpened(pageOf({ pageCount: 4 }));
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      await run((ctx) => ctx.showRecords({ page: 3, query: "", year: 2019 }));
      expect(getContext().recordsStatus).toBe("error");
      mockedService.searchRecords.mockResolvedValueOnce(apiOk(pageOf({ page: 3, year: 2019 })));
      await run((ctx) => ctx.retryRecords());
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 3,
        query: "",
        year: 2019,
      });
    });

    it("should return vehicleNotFound from showRecords without an open vehicle", async () => {
      await renderSignedIn();
      expect(await run((ctx) => ctx.showRecords({ page: 2, query: "", year: null }))).toEqual({
        ok: false,
        reason: "vehicleNotFound",
      });
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
    });
  });

  describe("profile", () => {
    const PROFILE: Profile = { email: "ana@mail.com", pendingEmail: "ana.perez@mail.com" };

    const pendingProfile = (): ReturnType<typeof deferred<ApiResult<Profile>>> => {
      const pending = deferred<ApiResult<Profile>>();
      mockedAccounts.getProfile.mockReturnValueOnce(pending.promise);
      return pending;
    };

    it("should start with no pending email", async () => {
      await renderSignedIn();
      expect(getContext().pendingEmail).toBeNull();
    });

    it("should ask getProfile once, keep the email and the pending email and return ok", async () => {
      await renderSignedIn();
      mockedAccounts.getProfile.mockResolvedValueOnce(apiOk(PROFILE));

      expect(await run((ctx) => ctx.enterProfile())).toEqual({ ok: true });

      expect(mockedAccounts.getProfile).toHaveBeenCalledTimes(1);
      expect(getContext().email).toBe("ana@mail.com");
      expect(getContext().pendingEmail).toBe("ana.perez@mail.com");
    });

    it("should close the open vehicle, like enterMyVehicles", async () => {
      await renderOpened();
      mockedAccounts.getProfile.mockResolvedValueOnce(apiOk(PROFILE));

      await run((ctx) => ctx.enterProfile());

      expect(getContext().vehicle).toBeNull();
    });

    it("should keep only the newest of two answers (R9)", async () => {
      await renderSignedIn();
      const first = pendingProfile();
      const second = pendingProfile();
      const firstEntry = start((ctx) => ctx.enterProfile());
      const secondEntry = start((ctx) => ctx.enterProfile());

      expect(
        await finish(secondEntry, () => {
          second.resolve(apiOk({ email: "ana@mail.com", pendingEmail: null }));
        })
      ).toEqual({ ok: true });
      expect(
        await finish(firstEntry, () => {
          first.resolve(apiOk(PROFILE));
        })
      ).toEqual({ ok: true });

      expect(getContext().pendingEmail).toBeNull();
    });

    it("should not let an old answer overwrite the notice of setPendingEmail", async () => {
      await renderSignedIn();
      const pending = pendingProfile();
      const entering = start((ctx) => ctx.enterProfile());

      act(() => {
        getContext().setPendingEmail("ana.p@mail.com");
      });

      expect(
        await finish(entering, () => {
          pending.resolve(apiOk({ email: "ana@mail.com", pendingEmail: null }));
        })
      ).toEqual({ ok: true });
      expect(getContext().pendingEmail).toBe("ana.p@mail.com");
    });

    it("should return network without changing the email nor the pending email", async () => {
      await renderSignedIn();
      act(() => {
        getContext().setPendingEmail("ana.perez@mail.com");
      });
      mockedAccounts.getProfile.mockResolvedValueOnce(apiNetworkError());

      expect(await run((ctx) => ctx.enterProfile())).toEqual({ ok: false, reason: "network" });

      expect(getContext().status).toBe("signedIn");
      expect(getContext().email).toBe("ana@mail.com");
      expect(getContext().pendingEmail).toBe("ana.perez@mail.com");
    });

    it("should end the session with the notice on 401 sessionClosed", async () => {
      await renderSignedIn();
      mockedAccounts.getProfile.mockResolvedValueOnce(apiHttpError(401, { code: "sessionClosed" }));

      expect(await run((ctx) => ctx.enterProfile())).toEqual({
        ok: false,
        reason: "sessionClosed",
      });

      expect(getContext().status).toBe("signedOut");
      expect(getContext().signOutNotice).toBe("sessionClosed");
    });

    it("should put the pending email back to null on endSession", async () => {
      await renderSignedIn();
      act(() => {
        getContext().setPendingEmail("ana.perez@mail.com");
      });

      act(() => {
        getContext().endSession(null);
      });

      expect(getContext().pendingEmail).toBeNull();
    });

    it("should put the pending email back to null on reload", async () => {
      await renderSignedIn();
      act(() => {
        getContext().setPendingEmail("ana.perez@mail.com");
      });
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe()));

      await run((ctx) => ctx.reload());

      expect(getContext().pendingEmail).toBeNull();
    });

    it("should discard an answer that arrives after reload", async () => {
      await renderSignedIn();
      const pending = pendingProfile();
      const entering = start((ctx) => ctx.enterProfile());
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe()));
      await run((ctx) => ctx.reload());

      await finish(entering, () => {
        pending.resolve(apiOk(PROFILE));
      });

      expect(getContext().pendingEmail).toBeNull();
    });

    it("should take the new email when it changed on the server (CL15)", async () => {
      await renderSignedIn();
      mockedAccounts.getProfile.mockResolvedValueOnce(
        apiOk({ email: "ana.perez@mail.com", pendingEmail: null })
      );

      await run((ctx) => ctx.enterProfile());

      expect(getContext().email).toBe("ana.perez@mail.com");
    });
  });

  describe("useGuanteraContext", () => {
    it("should throw outside the Provider", () => {
      jest.spyOn(console, "error").mockImplementation(() => undefined);
      expect(() => render(<Probe />)).toThrow();
    });
  });
});
