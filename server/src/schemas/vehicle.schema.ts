import { Type } from "typebox";

import { CurrentMileageSchema } from "@/schemas/me.schema";
import { KmInteger, RequestIdString, ServiceRecordSchema } from "@/schemas/service_record.schema";

export const PlateBody = Type.Object(
  { plate: Type.String({ maxLength: 9 }) },
  { additionalProperties: false }
);

export const AddVehicleBody = Type.Object(
  { requestId: RequestIdString, plate: Type.String({ maxLength: 9 }) },
  { additionalProperties: false }
);

export const MileageBody = Type.Object(
  { km: KmInteger, date: Type.String({ maxLength: 10 }) },
  { additionalProperties: false }
);

export const VehicleParams = Type.Object(
  { vehicleId: Type.String({ maxLength: 16 }) },
  { additionalProperties: false }
);

export const VehicleResponse = Type.Object({ id: Type.Integer(), plate: Type.String() });

export const VehicleSchema = Type.Object({
  id: Type.Integer(),
  plate: Type.String(),
  currentMileage: CurrentMileageSchema,
  records: Type.Array(ServiceRecordSchema),
});
