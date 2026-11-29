import { Type } from "typebox";

export const ServiceRecordSchema = Type.Object({
  id: Type.Integer(),
  date: Type.String(),
  km: Type.Integer(),
  workDone: Type.String(),
  costCents: Type.Union([Type.Integer(), Type.Null()]),
});

export const VehicleSchema = Type.Object({
  id: Type.Integer(),
  plate: Type.String(),
  records: Type.Array(ServiceRecordSchema),
});

export const MeSchema = Type.Object({
  email: Type.String(),
  vehicle: Type.Union([VehicleSchema, Type.Null()]),
});
