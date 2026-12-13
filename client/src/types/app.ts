import type { ICON_SIZES } from "@/constants/vars";

export interface ServiceRecord {
  id: number;
  date: string;
  km: number;
  workDone: string;
  costCents: number | null;
}

export type ServiceRecordData = Omit<ServiceRecord, "id">;

export interface CurrentMileage {
  km: number;
  date: string;
}

export interface Vehicle {
  id: number;
  plate: string;
  currentMileage: CurrentMileage | null;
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
  currentMileage: CurrentMileage | null;
}

export interface VehicleList {
  vehicleCount: number;
  page: number;
  pageCount: number;
  vehicles: VehicleSummary[];
}

export interface Me extends VehicleList {
  email: string;
}

export interface Profile {
  email: string;
  pendingEmail: string | null;
}

export interface RecordsView {
  page: number;
  query: string;
  year: number | null;
}

export interface ListView {
  page: number;
  year: number | null;
}

export interface VehicleRecordsPage {
  id: number;
  plate: string;
  recordCount: number;
  lastRecord: LastRecord | null;
  currentMileage: CurrentMileage | null;
  years: number[];
  year: number | null;
  matchCount: number;
  page: number;
  pageCount: number;
  records: ServiceRecord[];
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
  | "passwordTooLong"
  | "emailUnchanged"
  | "passwordUnchanged";

export type NoticeKey = "sessionClosed" | "passwordReset" | "accountDeleted";

export type ToastKey =
  | "vehicleAdded"
  | "plateUpdated"
  | "vehicleDeleted"
  | "recordSaved"
  | "recordUpdated"
  | "recordDeleted"
  | "passwordChanged"
  | "mileageUpdated";

export type AlertKey =
  "vehicleDeletedElsewhere" | "vehicleLimitReached" | "serviceDeletedElsewhere";

export interface RouteState {
  notice?: NoticeKey | undefined;
  email?: string | undefined;
  confirm?: "sent" | "pending" | undefined;
  entry?: true | undefined;
}

export interface LegacyAddress {
  from: string;
  to: string;
}

export interface Address {
  pathname: string;
  search: string;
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

export type EmailChangeErrors = Partial<Record<"email" | "password", FieldErrorKey>>;

export type PasswordChangeErrors = Partial<Record<"password" | "newPassword", FieldErrorKey>>;

export interface EmailChangeValues {
  email: string;
  password: string;
}

export interface PasswordChangeValues {
  password: string;
  newPassword: string;
}

export type EmailChangeResult =
  { ok: true; value: EmailChangeValues } | { ok: false; errors: EmailChangeErrors };

export type PasswordChangeResult =
  { ok: true; value: PasswordChangeValues } | { ok: false; errors: PasswordChangeErrors };

export type ServiceRecordFormResult =
  { ok: true; value: ServiceRecordData } | { ok: false; errors: ServiceRecordFormErrors };

export interface CoverPage {
  title: string;
  subtitle: string;
  plate: string;
  mileage: string | null;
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

export type IconSize = keyof typeof ICON_SIZES;

export interface TooltipPlacement {
  top: number;
  left: number;
  side: "below" | "above";
}

export interface MenuPlacement {
  side: "below" | "above";
  shift: number;
}
