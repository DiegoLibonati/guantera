export interface ServiceRecord {
  id: number;
  date: string;
  km: number;
  workDone: string;
  costCents: number | null;
}

export type ServiceRecordData = Omit<ServiceRecord, "id">;

export interface StoredData {
  plate: string;
  records: ServiceRecord[];
  nextId: number;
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
  | "costTooHigh";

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
