import { useCallback, useEffect, useRef, useState } from "react";

import type { JSX } from "react";
import type { ApiResult } from "@/types/api";
import type {
  CurrentMileage,
  ListView,
  Me,
  NoticeKey,
  RecordsView,
  ServiceRecordData,
  VehicleList,
  VehicleRecordsPage,
} from "@/types/app";
import type {
  ActionFailure,
  ActionResult,
  AddVehicleResult,
  LatestResult,
  ListResult,
  OpenResult,
  RecordResult,
} from "@/types/contexts";
import type { GuanteraProviderProps } from "@/types/props";
import type { ListStatus, SessionStatus } from "@/types/states";

import { GuanteraContext } from "@/contexts/GuanteraContext/GuanteraContext";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

interface SessionState {
  status: SessionStatus;
  email: string | null;
  pendingEmail: string | null;
  vehicleList: VehicleList;
  vehicle: VehicleRecordsPage | null;
  recordsQuery: string;
  recordsStatus: ListStatus;
  signOutNotice: NoticeKey | null;
}

type Failed = Exclude<ApiResult<unknown>, { ok: true }>;

type StateChange = (current: SessionState) => SessionState;

const OK = { ok: true } as const;

const VEHICLE_NOT_FOUND = { ok: false, reason: "vehicleNotFound" } as const;

const FIRST_VIEW: RecordsView = { page: 1, query: "", year: null };

const NO_VEHICLE = { vehicle: null, recordsQuery: "", recordsStatus: "ready" } as const;

const EMPTY_LIST: VehicleList = { vehicleCount: 0, page: 1, pageCount: 1, vehicles: [] };

const toVehicleList = ({ vehicleCount, page, pageCount, vehicles }: Me): VehicleList => ({
  vehicleCount,
  page,
  pageCount,
  vehicles,
});

const INITIAL_STATE: SessionState = {
  status: "loading",
  email: null,
  pendingEmail: null,
  vehicleList: EMPTY_LIST,
  ...NO_VEHICLE,
  signOutNotice: null,
};

const emptyRecordsPage = (
  id: number,
  plate: string,
  currentMileage: CurrentMileage | null
): VehicleRecordsPage => ({
  id,
  plate,
  recordCount: 0,
  lastRecord: null,
  currentMileage,
  years: [],
  year: null,
  matchCount: 0,
  page: 1,
  pageCount: 1,
  records: [],
});

const changeVehicle =
  (vehicleId: number, change: (vehicle: VehicleRecordsPage) => VehicleRecordsPage): StateChange =>
  (current) =>
    current.vehicle?.id === vehicleId ? { ...current, vehicle: change(current.vehicle) } : current;

const toReadFailure = (reason: ActionFailure): "network" | "sessionClosed" | "vehicleNotFound" =>
  reason === "sessionClosed" || reason === "vehicleNotFound" ? reason : "network";

const toRecordFailure = (
  reason: ActionFailure
): "network" | "sessionClosed" | "vehicleNotFound" | "serviceNotFound" =>
  reason === "serviceNotFound" ? reason : toReadFailure(reason);

export const GuanteraProvider = ({ children }: GuanteraProviderProps): JSX.Element => {
  const [state, setState] = useState<SessionState>(INITIAL_STATE);
  const stateRef = useRef<SessionState>(INITIAL_STATE);
  const freshListRef = useRef(false);
  const recordsRequestRef = useRef(0);
  const listRequestRef = useRef(0);
  const profileRequestRef = useRef(0);
  const lastViewRef = useRef<RecordsView>(FIRST_VIEW);

  const update = useCallback((change: StateChange): void => {
    stateRef.current = change(stateRef.current);
    setState(stateRef.current);
  }, []);

  const endSession = useCallback(
    (notice: NoticeKey | null): void => {
      freshListRef.current = false;
      recordsRequestRef.current += 1;
      listRequestRef.current += 1;
      profileRequestRef.current += 1;
      update(() => ({
        status: "signedOut",
        email: null,
        pendingEmail: null,
        vehicleList: EMPTY_LIST,
        ...NO_VEHICLE,
        signOutNotice: notice,
      }));
    },
    [update]
  );

  const reload = useCallback(async (): Promise<void> => {
    recordsRequestRef.current += 1;
    listRequestRef.current += 1;
    profileRequestRef.current += 1;
    update((current) => ({ ...current, status: "loading" }));
    const result = await VehicleService.getMe();
    if (result.ok) {
      freshListRef.current = true;
      update(() => ({
        status: "signedIn",
        email: result.data.email,
        pendingEmail: null,
        vehicleList: toVehicleList(result.data),
        ...NO_VEHICLE,
        signOutNotice: null,
      }));
      return;
    }
    if (result.kind === "http" && result.body.code === "noSession") {
      endSession(null);
      return;
    }
    if (result.kind === "http" && result.body.code === "sessionClosed") {
      endSession("sessionClosed");
      return;
    }
    update((current) => ({ ...current, status: "loadError" }));
  }, [endSession, update]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const fail = useCallback(
    (result: Failed): ActionFailure => {
      if (result.kind === "network") return "network";
      const { code } = result.body;
      if (code === "noSession" || code === "sessionClosed") {
        endSession(code === "sessionClosed" ? "sessionClosed" : null);
        return "sessionClosed";
      }
      if (
        code === "vehicleNotFound" ||
        code === "serviceNotFound" ||
        code === "plateTaken" ||
        code === "vehicleLimitReached"
      ) {
        return code;
      }
      return "network";
    },
    [endSession]
  );

  const applyList = useCallback(
    (request: number, result: ApiResult<Me>): ListResult => {
      if (request !== listRequestRef.current) return OK;
      if (result.ok) {
        update((current) => ({
          ...current,
          email: result.data.email,
          vehicleList: toVehicleList(result.data),
        }));
        return OK;
      }
      const reason = fail(result);
      return { ok: false, reason: reason === "sessionClosed" ? "sessionClosed" : "network" };
    },
    [fail, update]
  );

  const enterMyVehicles = useCallback(
    async (page = 1): Promise<ListResult> => {
      recordsRequestRef.current += 1;
      listRequestRef.current += 1;
      const request = listRequestRef.current;
      if (stateRef.current.vehicle !== null) update((current) => ({ ...current, ...NO_VEHICLE }));
      const fresh = freshListRef.current;
      freshListRef.current = false;
      if (page === 1 && fresh) return OK;
      return applyList(
        request,
        await (page === 1 ? VehicleService.getMe() : VehicleService.getMe(page))
      );
    },
    [applyList, update]
  );

  const showVehiclesPage = useCallback(
    async (page: number): Promise<ListResult> => {
      listRequestRef.current += 1;
      const request = listRequestRef.current;
      return applyList(request, await VehicleService.getMe(page));
    },
    [applyList]
  );

  const enterProfile = useCallback(async (): Promise<ListResult> => {
    recordsRequestRef.current += 1;
    profileRequestRef.current += 1;
    const request = profileRequestRef.current;
    if (stateRef.current.vehicle !== null) update((current) => ({ ...current, ...NO_VEHICLE }));
    const result = await AccountService.getProfile();
    if (request !== profileRequestRef.current) return OK;
    if (result.ok) {
      update((current) => ({
        ...current,
        email: result.data.email,
        pendingEmail: result.data.pendingEmail,
      }));
      return OK;
    }
    const reason = fail(result);
    return { ok: false, reason: reason === "sessionClosed" ? "sessionClosed" : "network" };
  }, [fail, update]);

  const setPendingEmail = useCallback(
    (email: string | null): void => {
      profileRequestRef.current += 1;
      update((current) => ({ ...current, pendingEmail: email }));
    },
    [update]
  );

  const discardFreshList = useCallback((): void => {
    freshListRef.current = false;
  }, []);

  const loadRecords = useCallback(
    async (vehicleId: number, view: RecordsView, showLoading: boolean): Promise<OpenResult> => {
      recordsRequestRef.current += 1;
      const request = recordsRequestRef.current;
      lastViewRef.current = view;
      if (showLoading) update((current) => ({ ...current, recordsStatus: "loading" }));
      const result = await VehicleService.searchRecords(vehicleId, view);
      if (request !== recordsRequestRef.current) return OK;
      if (result.ok) {
        update((current) => ({
          ...current,
          vehicle: result.data,
          recordsQuery: view.query,
          recordsStatus: "ready",
        }));
        return OK;
      }
      const reason = toReadFailure(fail(result));
      if (reason === "network") {
        update((current) =>
          current.recordsStatus === "loading" ? { ...current, recordsStatus: "error" } : current
        );
      } else if (reason === "vehicleNotFound") {
        update((current) => ({ ...current, recordsStatus: "ready" }));
      }
      return { ok: false, reason };
    },
    [fail, update]
  );

  const openVehicle = useCallback(
    async (vehicleId: number, view?: ListView): Promise<OpenResult> => {
      if (stateRef.current.vehicle?.id === vehicleId) return OK;
      return loadRecords(
        vehicleId,
        view ? { page: view.page, query: "", year: view.year } : FIRST_VIEW,
        false
      );
    },
    [loadRecords]
  );

  const loadShown = async (page: number | null, showLoading: boolean): Promise<OpenResult> => {
    const { vehicle, recordsQuery } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    return loadRecords(
      vehicle.id,
      { page: page ?? vehicle.page, query: recordsQuery, year: vehicle.year },
      showLoading
    );
  };

  const changeRecordsPage = (page: number): Promise<OpenResult> => loadShown(page, true);

  const searchRecords = async (query: string, year: number | null): Promise<OpenResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    return loadRecords(vehicle.id, { page: 1, query, year }, true);
  };

  const showRecords = async (view: RecordsView): Promise<OpenResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    return loadRecords(vehicle.id, view, true);
  };

  const retryRecords = async (): Promise<OpenResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    return loadRecords(vehicle.id, lastViewRef.current, true);
  };

  const getRecord = useCallback(
    async (id: number): Promise<RecordResult> => {
      const { vehicle } = stateRef.current;
      if (!vehicle) return VEHICLE_NOT_FOUND;
      const result = await VehicleService.getRecord(vehicle.id, id);
      if (result.ok) return { ok: true, record: result.data };
      return { ok: false, reason: toRecordFailure(fail(result)) };
    },
    [fail]
  );

  const addVehicle = async (requestId: string, plate: string): Promise<AddVehicleResult> => {
    const result = await VehicleService.addVehicle(requestId, plate);
    if (!result.ok) return { ok: false, reason: fail(result) };
    const { id, plate: saved } = result.data;
    recordsRequestRef.current += 1;
    lastViewRef.current = FIRST_VIEW;
    update((current) => ({
      ...current,
      vehicle: emptyRecordsPage(id, saved, null),
      recordsQuery: "",
      recordsStatus: "ready",
    }));
    return { ok: true, vehicleId: id };
  };

  const updatePlate = async (plate: string): Promise<ActionResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.updatePlate(vehicle.id, plate);
    if (!result.ok) return { ok: false, reason: fail(result) };
    update(changeVehicle(vehicle.id, (current) => ({ ...current, plate: result.data.plate })));
    return OK;
  };

  const updateMileage = async (km: number, date: string): Promise<ActionResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.updateMileage(vehicle.id, km, date);
    if (!result.ok) return { ok: false, reason: fail(result) };
    const saved = result.data;
    update(changeVehicle(vehicle.id, (current) => ({ ...current, currentMileage: saved })));
    return OK;
  };

  const deleteVehicle = async (): Promise<ActionResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.deleteVehicle(vehicle.id);
    if (!result.ok) return { ok: false, reason: fail(result) };
    return OK;
  };

  const addRecord = async (requestId: string, record: ServiceRecordData): Promise<ActionResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.addRecord(vehicle.id, requestId, record);
    if (!result.ok) return { ok: false, reason: fail(result) };
    return loadShown(null, false);
  };

  const updateRecord = async (id: number, record: ServiceRecordData): Promise<ActionResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.updateRecord(vehicle.id, id, record);
    if (result.ok) return loadShown(null, false);
    const reason = fail(result);
    if (reason !== "serviceNotFound") return { ok: false, reason };
    const shown = await loadShown(null, false);
    if (!shown.ok && shown.reason !== "network") return shown;
    return { ok: false, reason };
  };

  const deleteRecord = async (id: number): Promise<ActionResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.deleteRecord(vehicle.id, id);
    if (!result.ok) return { ok: false, reason: fail(result) };
    return loadShown(null, false);
  };

  const fetchLatest = async (): Promise<LatestResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.getVehicle(vehicle.id);
    if (!result.ok) return { ok: false, reason: toReadFailure(fail(result)) };
    const latest = result.data;
    if (latest.records.length === 0) {
      update(
        changeVehicle(vehicle.id, () =>
          emptyRecordsPage(latest.id, latest.plate, latest.currentMileage)
        )
      );
    }
    return { ok: true, vehicle: latest };
  };

  return (
    <GuanteraContext.Provider
      value={{
        status: state.status,
        email: state.email,
        pendingEmail: state.pendingEmail,
        vehicleList: state.vehicleList,
        vehicle: state.vehicle,
        recordsQuery: state.recordsQuery,
        recordsStatus: state.recordsStatus,
        signOutNotice: state.signOutNotice,
        reload,
        endSession,
        enterMyVehicles,
        showVehiclesPage,
        discardFreshList,
        enterProfile,
        setPendingEmail,
        openVehicle,
        changeRecordsPage,
        searchRecords,
        showRecords,
        retryRecords,
        getRecord,
        addVehicle,
        updatePlate,
        updateMileage,
        deleteVehicle,
        addRecord,
        updateRecord,
        deleteRecord,
        fetchLatest,
      }}
    >
      {children}
    </GuanteraContext.Provider>
  );
};
