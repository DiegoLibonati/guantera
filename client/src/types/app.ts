export interface ServiceRecord {
  id: number;
  date: string;
  km: number;
  workDone: string;
  costCents: number | null;
}

export type ServiceRecordData = Omit<ServiceRecord, "id">;

export interface Vehicle {
  id: number;
  plate: string;
  records: ServiceRecord[];
}

export interface LastRecord {
  date: string;
  km: number;
}

export interface VehicleSummary {
  id: number;
  plate: string;
  recordCount: number;
  lastRecord: LastRecord | null;
}

export interface Me {
  email: string;
  vehicles: VehicleSummary[];
}

export type FieldErrorKey =
  | "plateInvalid"
  | "dateRequired"
  | "dateInvalid"
  | "dateFuture"
  | "kmRequired"
  | "kmInvalid"
  | "kmTooHigh"
  | "workDoneRequired"
  | "workDoneUnsupportedCharacters"
  | "costInvalid"
  | "costTooHigh"
  | "emailRequired"
  | "emailInvalid"
  | "passwordRequired"
  | "passwordTooShort"
  | "passwordTooLong";

export type NoticeKey = "sessionClosed" | "passwordReset" | "accountDeleted";

export type ToastKey =
  | "vehicleAdded"
  | "plateUpdated"
  | "vehicleDeleted"
  | "recordSaved"
  | "recordUpdated"
  | "recordDeleted";

export type AlertKey =
  "vehicleDeletedElsewhere" | "vehicleLimitReached" | "serviceDeletedElsewhere";

export interface RouteState {
  notice?: NoticeKey | undefined;
  email?: string | undefined;
  confirm?: "sent" | "pending" | undefined;
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: FieldErrorKey };

export interface ServiceRecordFormValues {
  date: string;
  km: string;
  workDone: string;
  cost: string;
}

export type ServiceRecordFormField = keyof ServiceRecordFormValues;

export type ServiceRecordFormErrors = Partial<Record<ServiceRecordFormField, FieldErrorKey>>;

export type ServiceRecordFormResult =
  { ok: true; value: ServiceRecordData } | { ok: false; errors: ServiceRecordFormErrors };

export interface CoverPage {
  title: string;
  subtitle: string;
  plate: string;
  downloadedOn: string;
  recordCount: string;
  footer: string;
}

export interface RecordPage {
  heading: string;
  date: string;
  km: string;
  workDone: string;
  cost: string;
  footer: string;
}

export interface LogbookContent {
  fileName: string;
  cover: CoverPage;
  pages: RecordPage[];
  totalPages: number;
}
