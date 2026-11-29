import type { NoticeKey, ServiceRecordData, Vehicle } from "@/types/app";
import type { SessionStatus } from "@/types/states";

export type ActionFailure = "network" | "sessionClosed" | "vehicleNotFound" | "serviceNotFound";

export type ActionResult = { ok: true } | { ok: false; reason: ActionFailure };

export type LatestResult =
  | { ok: true; vehicle: Vehicle }
  | { ok: false; reason: "network" | "sessionClosed" | "vehicleNotFound" };

export interface GuanteraContext {
  status: SessionStatus;
  email: string | null;
  vehicle: Vehicle | null;
  signOutNotice: NoticeKey | null;
  reload: () => Promise<void>;
  endSession: (notice: NoticeKey | null) => void;
  registerPlate: (plate: string) => Promise<ActionResult>;
  updatePlate: (plate: string) => Promise<ActionResult>;
  deleteVehicle: () => Promise<ActionResult>;
  addRecord: (requestId: string, record: ServiceRecordData) => Promise<ActionResult>;
  updateRecord: (id: number, record: ServiceRecordData) => Promise<ActionResult>;
  deleteRecord: (id: number) => Promise<ActionResult>;
  fetchLatest: () => Promise<LatestResult>;
}
