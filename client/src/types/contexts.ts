import type {
  AlertKey,
  ListView,
  NoticeKey,
  RecordsView,
  ServiceRecord,
  ServiceRecordData,
  ToastKey,
  Vehicle,
  VehicleList,
  VehicleRecordsPage,
} from "@/types/app";
import type { ListStatus, SessionStatus } from "@/types/states";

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

export type RecordResult =
  | { ok: true; record: ServiceRecord }
  | { ok: false; reason: "network" | "sessionClosed" | "vehicleNotFound" | "serviceNotFound" };

export type LatestResult =
  | { ok: true; vehicle: Vehicle }
  | { ok: false; reason: "network" | "sessionClosed" | "vehicleNotFound" };

export interface GuanteraContext {
  status: SessionStatus;
  email: string | null;
  pendingEmail: string | null;
  vehicleList: VehicleList;
  vehicle: VehicleRecordsPage | null;
  recordsQuery: string;
  recordsStatus: ListStatus;
  signOutNotice: NoticeKey | null;
  reload: () => Promise<void>;
  endSession: (notice: NoticeKey | null) => void;
  enterMyVehicles: (page?: number) => Promise<ListResult>;
  showVehiclesPage: (page: number) => Promise<ListResult>;
  discardFreshList: () => void;
  enterProfile: () => Promise<ListResult>;
  setPendingEmail: (email: string | null) => void;
  openVehicle: (vehicleId: number, view?: ListView) => Promise<OpenResult>;
  changeRecordsPage: (page: number) => Promise<OpenResult>;
  searchRecords: (query: string, year: number | null) => Promise<OpenResult>;
  showRecords: (view: RecordsView) => Promise<OpenResult>;
  retryRecords: () => Promise<OpenResult>;
  getRecord: (id: number) => Promise<RecordResult>;
  addVehicle: (requestId: string, plate: string) => Promise<AddVehicleResult>;
  updatePlate: (plate: string) => Promise<ActionResult>;
  updateMileage: (km: number, date: string) => Promise<ActionResult>;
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
