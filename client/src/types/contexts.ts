import type {
  AlertKey,
  NoticeKey,
  ServiceRecordData,
  ToastKey,
  Vehicle,
  VehicleSummary,
} from "@/types/app";
import type { SessionStatus } from "@/types/states";

export type ActionFailure =
  | "network"
  | "sessionClosed"
  | "vehicleNotFound"
  | "serviceNotFound"
  | "plateTaken"
  | "vehicleLimitReached";

export type ActionResult = { ok: true } | { ok: false; reason: ActionFailure };

export type ListResult = { ok: true } | { ok: false; reason: "network" | "sessionClosed" };

export type OpenResult =
  { ok: true } | { ok: false; reason: "network" | "sessionClosed" | "vehicleNotFound" };

export type AddVehicleResult =
  { ok: true; vehicleId: number } | { ok: false; reason: ActionFailure };

export type LatestResult =
  | { ok: true; vehicle: Vehicle }
  | { ok: false; reason: "network" | "sessionClosed" | "vehicleNotFound" };

export interface GuanteraContext {
  status: SessionStatus;
  email: string | null;
  vehicles: VehicleSummary[];
  vehicle: Vehicle | null;
  signOutNotice: NoticeKey | null;
  reload: () => Promise<void>;
  endSession: (notice: NoticeKey | null) => void;
  enterMyVehicles: () => Promise<ListResult>;
  discardFreshList: () => void;
  openVehicle: (vehicleId: number) => Promise<OpenResult>;
  addVehicle: (requestId: string, plate: string) => Promise<AddVehicleResult>;
  updatePlate: (plate: string) => Promise<ActionResult>;
  deleteVehicle: () => Promise<ActionResult>;
  addRecord: (requestId: string, record: ServiceRecordData) => Promise<ActionResult>;
  updateRecord: (id: number, record: ServiceRecordData) => Promise<ActionResult>;
  deleteRecord: (id: number) => Promise<ActionResult>;
  fetchLatest: () => Promise<LatestResult>;
}

export interface NoticeContext {
  toast: { key: ToastKey; id: number } | null;
  showToast: (key: ToastKey) => void;
  alert: { key: AlertKey; path: string } | null;
  showAlert: (key: AlertKey, path: string) => void;
  clearAlert: () => void;
}
