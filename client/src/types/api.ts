import type { FieldErrorKey } from "@/types/app";

export type ApiErrorCode =
  | "invalidFields"
  | "invalidPayload"
  | "noSession"
  | "sessionClosed"
  | "invalidCredentials"
  | "emailNotConfirmed"
  | "wrongPassword"
  | "forbiddenOrigin"
  | "vehicleNotFound"
  | "serviceNotFound"
  | "notFound"
  | "emailTaken"
  | "plateTaken"
  | "vehicleLimitReached"
  | "linkExpired"
  | "unsupportedMediaType"
  | "tooManyAttempts"
  | "emailRateLimited"
  | "internal"
  | "emailUnavailable"
  | "unavailable";

export interface ApiErrorBody {
  code: ApiErrorCode;
  fields?: Partial<Record<"email" | "password" | "newPassword", FieldErrorKey>> | undefined;
  email?: string | undefined;
}

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; kind: "network" }
  | { ok: false; kind: "http"; status: number; body: ApiErrorBody };

export interface EmailResponse {
  email: string;
}

export interface PendingEmailResponse {
  pendingEmail: string;
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
