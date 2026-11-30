import { Type } from "typebox";

export const VehicleSummarySchema = Type.Object({
  id: Type.Integer(),
  plate: Type.String(),
  recordCount: Type.Integer(),
});

export const MeSchema = Type.Object({
  email: Type.String(),
  vehicles: Type.Array(VehicleSummarySchema),
});
