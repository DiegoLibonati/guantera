import { Type } from "typebox";

export const MeQuery = Type.Object(
  { page: Type.Optional(Type.String({ pattern: "^[1-9][0-9]{0,5}$" })) },
  { additionalProperties: false }
);

export const LastRecordSchema = Type.Union([
  Type.Object({ date: Type.String(), km: Type.Integer() }),
  Type.Null(),
]);

export const CurrentMileageSchema = Type.Union([
  Type.Object({ km: Type.Integer(), date: Type.String() }),
  Type.Null(),
]);

export const VehicleSummarySchema = Type.Object({
  id: Type.Integer(),
  plate: Type.String(),
  recordCount: Type.Integer(),
  lastRecord: LastRecordSchema,
  currentMileage: CurrentMileageSchema,
});

export const MeSchema = Type.Object({
  email: Type.String(),
  vehicleCount: Type.Integer(),
  page: Type.Integer(),
  pageCount: Type.Integer(),
  vehicles: Type.Array(VehicleSummarySchema),
});
