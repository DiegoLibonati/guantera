import type { ERROR_CODES, FIELD_CODES } from "@/constants/codes.constant";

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

export interface Me {
  email: string;
  vehicleCount: number;
  page: number;
  pageCount: number;
  vehicles: VehicleSummary[];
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

export interface ServiceSearch {
  page: number;
  terms: string[];
  year: number | null;
}

export interface Profile {
  email: string;
  pendingEmail: string | null;
}

export interface PendingEmail {
  pendingEmail: string;
}

export type EmailKind = "confirm" | "reset" | "email_change";

export interface PendingReset {
  email: string;
  emailKey: Buffer;
  token: string;
  reservedAt: string;
  ip: string | null;
}

export interface SessionAccount {
  id: string;
  email: string;
}

export type ActivityEvent =
  | "login_succeeded"
  | "login_failed"
  | "login_locked"
  | "confirmation_link_requested"
  | "reset_link_requested"
  | "account_created"
  | "account_confirmed"
  | "account_deleted"
  | "password_reset"
  | "email_failed"
  | "error"
  | "email_change_requested"
  | "email_changed"
  | "password_changed";

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export type FieldCode = (typeof FIELD_CODES)[keyof typeof FIELD_CODES];

export type FieldErrors = Partial<Record<"email" | "password" | "newPassword", FieldCode>>;

export type FieldResult<T> = { ok: true; value: T } | { ok: false; code: FieldCode };

export interface Failure {
  ok: false;
  code: ErrorCode;
  fields?: FieldErrors | undefined;
  email?: string | undefined;
}

export type Result<T> = { ok: true; value: T } | Failure;
