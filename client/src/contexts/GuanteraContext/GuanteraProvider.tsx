import { useCallback, useEffect, useState } from "react";

import type { JSX } from "react";
import type { ApiResult } from "@/types/api";
import type { NoticeKey, ServiceRecordData, Vehicle } from "@/types/app";
import type { ActionFailure, ActionResult, LatestResult } from "@/types/contexts";
import type { GuanteraProviderProps } from "@/types/props";
import type { SessionStatus } from "@/types/states";

import { GuanteraContext } from "@/contexts/GuanteraContext/GuanteraContext";

import VehicleService from "@/services/vehicleService";

interface SessionState {
  status: SessionStatus;
  email: string | null;
  vehicle: Vehicle | null;
  signOutNotice: NoticeKey | null;
}

type Failed = Exclude<ApiResult<unknown>, { ok: true }>;

const OK: ActionResult = { ok: true };

const VEHICLE_NOT_FOUND: ActionResult = { ok: false, reason: "vehicleNotFound" };

const INITIAL_STATE: SessionState = {
  status: "loading",
  email: null,
  vehicle: null,
  signOutNotice: null,
};

const updateVehicle =
  (vehicleId: number, change: (vehicle: Vehicle) => Vehicle) =>
  (current: SessionState): SessionState =>
    current.vehicle?.id === vehicleId ? { ...current, vehicle: change(current.vehicle) } : current;

export const GuanteraProvider = ({ children }: GuanteraProviderProps): JSX.Element => {
  const [state, setState] = useState<SessionState>(INITIAL_STATE);
  const { vehicle } = state;

  const endSession = useCallback((notice: NoticeKey | null): void => {
    setState({ status: "signedOut", email: null, vehicle: null, signOutNotice: notice });
  }, []);

  const reload = useCallback(async (): Promise<void> => {
    setState((current) => ({ ...current, status: "loading" }));
    const result = await VehicleService.getMe();
    if (result.ok) {
      setState({
        status: "signedIn",
        email: result.data.email,
        vehicle: result.data.vehicle,
        signOutNotice: null,
      });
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
    setState((current) => ({ ...current, status: "loadError" }));
  }, [endSession]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const fail = (result: Failed): ActionFailure => {
    if (result.kind === "network") return "network";
    const { code } = result.body;
    if (code === "noSession" || code === "sessionClosed") {
      endSession(code === "sessionClosed" ? "sessionClosed" : null);
      return "sessionClosed";
    }
    if (code === "vehicleNotFound") {
      setState((current) => ({ ...current, vehicle: null }));
      return "vehicleNotFound";
    }
    if (code === "serviceNotFound") return "serviceNotFound";
    return "network";
  };

  const registerPlate = async (plate: string): Promise<ActionResult> => {
    const result = await VehicleService.registerPlate(plate);
    if (!result.ok) return { ok: false, reason: fail(result) };
    const { id, plate: saved } = result.data;
    setState((current) => ({
      ...current,
      vehicle:
        current.vehicle?.id === id
          ? { ...current.vehicle, plate: saved }
          : { id, plate: saved, records: [] },
    }));
    return OK;
  };

  const updatePlate = async (plate: string): Promise<ActionResult> => {
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.updatePlate(vehicle.id, plate);
    if (!result.ok) return { ok: false, reason: fail(result) };
    setState(updateVehicle(vehicle.id, (current) => ({ ...current, plate: result.data.plate })));
    return OK;
  };

  const deleteVehicle = async (): Promise<ActionResult> => {
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.deleteVehicle(vehicle.id);
    if (!result.ok) return { ok: false, reason: fail(result) };
    setState((current) =>
      current.vehicle?.id === vehicle.id ? { ...current, vehicle: null } : current
    );
    return OK;
  };

  const addRecord = async (requestId: string, record: ServiceRecordData): Promise<ActionResult> => {
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.addRecord(vehicle.id, requestId, record);
    if (!result.ok) return { ok: false, reason: fail(result) };
    const saved = result.data;
    setState(
      updateVehicle(vehicle.id, (current) =>
        current.records.some((item) => item.id === saved.id)
          ? current
          : { ...current, records: [...current.records, saved] }
      )
    );
    return OK;
  };

  const removeRecord = (vehicleId: number, id: number): void => {
    setState(
      updateVehicle(vehicleId, (current) => ({
        ...current,
        records: current.records.filter((item) => item.id !== id),
      }))
    );
  };

  const updateRecord = async (id: number, record: ServiceRecordData): Promise<ActionResult> => {
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.updateRecord(vehicle.id, id, record);
    if (!result.ok) {
      const reason = fail(result);
      if (reason === "serviceNotFound") removeRecord(vehicle.id, id);
      return { ok: false, reason };
    }
    const saved = result.data;
    setState(
      updateVehicle(vehicle.id, (current) => ({
        ...current,
        records: current.records.map((item) => (item.id === saved.id ? saved : item)),
      }))
    );
    return OK;
  };

  const deleteRecord = async (id: number): Promise<ActionResult> => {
    if (!vehicle) return VEHICLE_NOT_FOUND;
    const result = await VehicleService.deleteRecord(vehicle.id, id);
    if (!result.ok) return { ok: false, reason: fail(result) };
    removeRecord(vehicle.id, id);
    return OK;
  };

  const fetchLatest = async (): Promise<LatestResult> => {
    if (!vehicle) return { ok: false, reason: "vehicleNotFound" };
    const result = await VehicleService.getMe();
    if (!result.ok) {
      const reason = fail(result);
      return { ok: false, reason: reason === "serviceNotFound" ? "network" : reason };
    }
    const latest = result.data.vehicle;
    if (latest?.id !== vehicle.id) {
      setState((current) => ({ ...current, vehicle: null }));
      return { ok: false, reason: "vehicleNotFound" };
    }
    return { ok: true, vehicle: latest };
  };

  return (
    <GuanteraContext.Provider
      value={{
        status: state.status,
        email: state.email,
        vehicle,
        signOutNotice: state.signOutNotice,
        reload,
        endSession,
        registerPlate,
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
