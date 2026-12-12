import { Type } from "typebox";

import { CurrentMileageSchema, LastRecordSchema } from "@/schemas/me.schema";

import {
  MAX_PAGE,
  MAX_SEARCH_YEAR,
  MIN_SEARCH_YEAR,
  SEARCH_QUERY_MAX_CHARS,
} from "@/constants/vars.constant";

export const RequestIdString = Type.String({
  pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
});

export const ServiceRecordSchema = Type.Object({
  id: Type.Integer(),
  date: Type.String(),
  km: Type.Integer(),
  workDone: Type.String(),
  costCents: Type.Union([Type.Integer(), Type.Null()]),
});

export const KmInteger = Type.Integer({ minimum: 0, maximum: 2000000 });

const recordFields = {
  date: Type.String({ maxLength: 10 }),
  km: KmInteger,
  workDone: Type.String({ minLength: 1, maxLength: 500 }),
  costCents: Type.Union([Type.Integer({ minimum: 0, maximum: 99999999999 }), Type.Null()]),
};

export const ServiceRecordBody = Type.Object(recordFields, { additionalProperties: false });

export const NewServiceRecordBody = Type.Object(
  { requestId: RequestIdString, ...recordFields },
  { additionalProperties: false }
);

export const ServiceParams = Type.Object(
  { vehicleId: Type.String({ maxLength: 16 }), serviceId: Type.String({ maxLength: 16 }) },
  { additionalProperties: false }
);

export const ServiceSearchBody = Type.Object(
  {
    page: Type.Integer({ minimum: 1, maximum: MAX_PAGE }),
    query: Type.String({ maxLength: SEARCH_QUERY_MAX_CHARS }),
    year: Type.Union([
      Type.Integer({ minimum: MIN_SEARCH_YEAR, maximum: MAX_SEARCH_YEAR }),
      Type.Null(),
    ]),
  },
  { additionalProperties: false }
);

export const VehicleRecordsPageSchema = Type.Object({
  id: Type.Integer(),
  plate: Type.String(),
  recordCount: Type.Integer(),
  lastRecord: LastRecordSchema,
  currentMileage: CurrentMileageSchema,
  years: Type.Array(Type.Integer()),
  year: Type.Union([Type.Integer(), Type.Null()]),
  matchCount: Type.Integer(),
  page: Type.Integer(),
  pageCount: Type.Integer(),
  records: Type.Array(ServiceRecordSchema),
});
