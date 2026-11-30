import { Type } from "typebox";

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

const recordFields = {
  date: Type.String({ maxLength: 10 }),
  km: Type.Integer({ minimum: 0, maximum: 2000000 }),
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
