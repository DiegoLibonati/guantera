import type { Static } from "typebox";
import type { GuanteraApp } from "@/types/server";

import VehicleController from "@/controllers/vehicle.controller";

import { CurrentMileageSchema } from "@/schemas/me.schema";
import {
  AddVehicleBody,
  MileageBody,
  PlateBody,
  VehicleParams,
  VehicleResponse,
  VehicleSchema,
} from "@/schemas/vehicle.schema";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

export default function vehicleRoutes(app: GuanteraApp, _options: unknown, done: () => void): void {
  app.get<{ Params: Static<typeof VehicleParams> }>(
    "/vehicles/:vehicleId",
    {
      onRequest: [app.requireSession],
      schema: { params: VehicleParams, response: { [SUCCESS_STATUS.ok]: VehicleSchema } },
    },
    VehicleController.getVehicle
  );
  app.post<{ Body: Static<typeof AddVehicleBody> }>(
    "/vehicles",
    {
      onRequest: [app.requireSession],
      schema: {
        body: AddVehicleBody,
        response: {
          [SUCCESS_STATUS.ok]: VehicleResponse,
          [SUCCESS_STATUS.created]: VehicleResponse,
        },
      },
    },
    VehicleController.add
  );
  app.patch<{ Params: Static<typeof VehicleParams>; Body: Static<typeof PlateBody> }>(
    "/vehicles/:vehicleId",
    {
      onRequest: [app.requireSession],
      schema: {
        params: VehicleParams,
        body: PlateBody,
        response: { [SUCCESS_STATUS.ok]: VehicleResponse },
      },
    },
    VehicleController.updatePlate
  );
  app.put<{ Params: Static<typeof VehicleParams>; Body: Static<typeof MileageBody> }>(
    "/vehicles/:vehicleId/mileage",
    {
      onRequest: [app.requireSession],
      schema: {
        params: VehicleParams,
        body: MileageBody,
        response: { [SUCCESS_STATUS.ok]: CurrentMileageSchema },
      },
    },
    VehicleController.updateMileage
  );
  app.delete<{ Params: Static<typeof VehicleParams> }>(
    "/vehicles/:vehicleId",
    { onRequest: [app.requireSession], schema: { params: VehicleParams } },
    VehicleController.delete
  );
  done();
}
