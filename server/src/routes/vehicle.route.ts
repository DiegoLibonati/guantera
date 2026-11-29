import type { Static } from "typebox";
import type { GuanteraApp } from "@/types/server";

import VehicleController from "@/controllers/vehicle.controller";

import { PlateBody, VehicleParams, VehicleResponse } from "@/schemas/vehicle.schema";

export default function vehicleRoutes(app: GuanteraApp, _options: unknown, done: () => void): void {
  app.post<{ Body: Static<typeof PlateBody> }>(
    "/vehicles",
    {
      onRequest: [app.requireSession],
      schema: { body: PlateBody, response: { 200: VehicleResponse } },
    },
    VehicleController.register
  );
  app.patch<{ Params: Static<typeof VehicleParams>; Body: Static<typeof PlateBody> }>(
    "/vehicles/:vehicleId",
    {
      onRequest: [app.requireSession],
      schema: { params: VehicleParams, body: PlateBody, response: { 200: VehicleResponse } },
    },
    VehicleController.updatePlate
  );
  app.delete<{ Params: Static<typeof VehicleParams> }>(
    "/vehicles/:vehicleId",
    { onRequest: [app.requireSession], schema: { params: VehicleParams } },
    VehicleController.delete
  );
  done();
}
