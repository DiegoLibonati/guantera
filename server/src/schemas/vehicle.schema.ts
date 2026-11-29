import { Type } from "typebox";

export const PlateBody = Type.Object(
  { plate: Type.String({ maxLength: 9 }) },
  { additionalProperties: false }
);

export const VehicleParams = Type.Object(
  { vehicleId: Type.String({ maxLength: 16 }) },
  { additionalProperties: false }
);

export const VehicleResponse = Type.Object({ id: Type.Integer(), plate: Type.String() });
