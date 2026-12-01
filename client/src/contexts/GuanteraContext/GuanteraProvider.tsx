import { useCallback, useEffect, useRef, useState } from "react";

import type { JSX } from "react";
import type { ApiResult } from "@/types/api";
import type { NoticeKey, ServiceRecordData, Vehicle, VehicleSummary } from "@/types/app";
import type {
  ActionFailure,
  ActionResult,
  AddVehicleResult,
  LatestResult,
  ListResult,
  OpenResult,
} from "@/types/contexts";
import type { GuanteraProviderProps } from "@/types/props";
import type { SessionStatus } from "@/types/states";

import { GuanteraContext } from "@/contexts/GuanteraContext/GuanteraContext";

import VehicleService from "@/services/vehicleService";

interface SessionState {
  status: SessionStatus;
  email: string | null;
  vehicles: VehicleSummary[];
  vehicle: Vehicle | null;
  signOutNotice: NoticeKey | null;
}

type Failed = Exclude<ApiResult<unknown>, { ok: true }>;

type StateChange = (current: SessionState) => SessionState;

const OK = { ok: true } as const;

const VEHICLE_NOT_FOUND = { ok: false, reason: "vehicleNotFound" } as const;

const INITIAL_STATE: SessionState = {
  status: "loading",
  email: null,
  vehicles: [],
  vehicle: null,
  signOutNotice: null,
};

const updateVehicle =
  (vehicleId: number, change: (vehicle: Vehicle) => Vehicle): StateChange =>
  (current) =>
    current.vehicle?.id === vehicleId ? { ...current, vehicle: change(current.vehicle) } : current;

const toReadFailure = (reason: ActionFailure): "network" | "sessionClosed" | "vehicleNotFound" =>
  reason === "sessionClosed" || reason === "vehicleNotFound" ? reason : "network";

export const GuanteraProvider = ({ children }: GuanteraProviderProps): JSX.Element => {
  const [state, setState] = useState<SessionState>(INITIAL_STATE);
  const stateRef = useRef<SessionState>(INITIAL_STATE);
  const freshListRef = useRef(false);
  const openingRef = useRef<number | null>(null);

  const update = useCallback((change: StateChange): void => {
    stateRef.current = change(stateRef.current);
    setState(stateRef.current);
  }, []);

  const endSession = useCallback(
    (notice: NoticeKey | null): void => {
      freshListRef.current = false;
      update(() => ({
        status: "signedOut",
        email: null,
        vehicles: [],
        vehicle: null,
        signOutNotice: notice,
      }));
    },
    [update]
  );

  const reload = useCallback(async (): Promise<void> => {
    update((current) => ({ ...current, status: "loading" }));
    const result = await VehicleService.getMe();
    if (result.ok) {
      freshListRef.current = true;
      update(() => ({
        status: "signedIn",
        email: result.data.email,
        vehicles: result.data.vehicles,
        vehicle: null,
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

  const enterMyVehicles = useCallback(async (): Promise<ListResult> => {
    openingRef.current = null;
    if (stateRef.current.vehicle !== null) update((current) => ({ ...current, vehicle: null }));
    if (freshListRef.current) {
      freshListRef.current = false;
      return OK;
    }
    const result = await VehicleService.getMe();
    if (result.ok) {
      update((current) => ({
        ...current,
        email: result.data.email,
        vehicles: result.data.vehicles,
      }));
      return OK;
    }
    const reason = fail(result);
    return { ok: false, reason: reason === "sessionClosed" ? "sessionClosed" : "network" };
  }, [fail, update]);

  const discardFreshList = useCallback((): void => {
    freshListRef.current = false;
  }, []);

  const openVehicle = useCallback(
    async (vehicleId: number): Promise<OpenResult> => {
      if (stateRef.current.vehicle?.id === vehicleId) return OK;
      openingRef.current = vehicleId;
      const result = await VehicleService.getVehicle(vehicleId);
      if (!result.ok) return { ok: false, reason: toReadFailure(fail(result)) };
      if (openingRef.current === vehicleId) {
        update((current) => ({ ...current, vehicle: result.data }));
      }
      return OK;
    },
    [fail, update]
  );

  const addVehicle = async (requestId: string, plate: string): Promise<AddVehicleResult> => {
    const result = await VehicleService.addVehicle(requestId, plate);
    if (!result.ok) return { ok: false, reason: fail(result) };
    const { id, plate: saved } = result.data;
    update((current) => ({ ...current, vehicle: { id, plate: saved, records: [] } }));
    return { ok: true, vehicleId: id };
  };

  const updatePlate = async (plate: string): Promise<ActionResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.updatePlate(vehicle.id, plate);
    if (!result.ok) return { ok: false, reason: fail(result) };
    update(updateVehicle(vehicle.id, (current) => ({ ...current, plate: result.data.plate })));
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
    const saved = result.data;
    update(
      updateVehicle(vehicle.id, (current) =>
        current.records.some((item) => item.id === saved.id)
          ? current
          : { ...current, records: [...current.records, saved] }
      )
    );
    return OK;
  };

  const removeRecord = (vehicleId: number, id: number): void => {
    update(
      updateVehicle(vehicleId, (current) => ({
        ...current,
        records: current.records.filter((item) => item.id !== id),
      }))
    );
  };

  const updateRecord = async (id: number, record: ServiceRecordData): Promise<ActionResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.updateRecord(vehicle.id, id, record);
    if (!result.ok) {
      const reason = fail(result);
      if (reason === "serviceNotFound") removeRecord(vehicle.id, id);
      return { ok: false, reason };
    }
    const saved = result.data;
    update(
      updateVehicle(vehicle.id, (current) => ({
        ...current,
        records: current.records.map((item) => (item.id === saved.id ? saved : item)),
      }))
    );
    return OK;
  };

  const deleteRecord = async (id: number): Promise<ActionResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.deleteRecord(vehicle.id, id);
    if (!result.ok) return { ok: false, reason: fail(result) };
    removeRecord(vehicle.id, id);
    return OK;
  };

  const fetchLatest = async (): Promise<LatestResult> => {
    const { vehicle } = stateRef.current;
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.getVehicle(vehicle.id);
    if (!result.ok) return { ok: false, reason: toReadFailure(fail(result)) };
    const latest = result.data;
    if (latest.records.length === 0) update(updateVehicle(vehicle.id, () => latest));
    return { ok: true, vehicle: latest };
  };

  return (
    <GuanteraContext.Provider
      value={{
        status: state.status,
        email: state.email,
        vehicles: state.vehicles,
        vehicle: state.vehicle,
        signOutNotice: state.signOutNotice,
        reload,
        endSession,
        enterMyVehicles,
        discardFreshList,
        openVehicle,
        addVehicle,
        updatePlate,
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
