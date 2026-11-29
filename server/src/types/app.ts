import type { ERROR_STATUS } from "@/constants/codes.constant";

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

export interface Me {
  email: string;
  vehicle: Vehicle | null;
}

export type EmailKind = "confirm" | "reset";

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
  | "error";

export type ErrorCode = keyof typeof ERROR_STATUS;

export type FieldCode =
  "emailRequired" | "emailInvalid" | "passwordRequired" | "passwordTooShort" | "passwordTooLong";

export type FieldErrors = Partial<Record<"email" | "password", FieldCode>>;

export type FieldResult<T> = { ok: true; value: T } | { ok: false; code: FieldCode };

export interface Failure {
  ok: false;
  code: ErrorCode;
  fields?: FieldErrors | undefined;
  email?: string | undefined;
}

export type Result<T> = { ok: true; value: T } | Failure;
