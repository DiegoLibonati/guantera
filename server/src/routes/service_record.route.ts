import type { Static } from "typebox";
import type { GuanteraApp } from "@/types/server";

import ServiceRecordController from "@/controllers/service_record.controller";

import {
  NewServiceRecordBody,
  ServiceParams,
  ServiceRecordBody,
  ServiceRecordSchema,
  ServiceSearchBody,
  VehicleRecordsPageSchema,
} from "@/schemas/service_record.schema";
import { VehicleParams } from "@/schemas/vehicle.schema";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

export default function serviceRecordRoutes(
  app: GuanteraApp,
  _options: unknown,
  done: () => void
): void {
  app.post<{ Params: Static<typeof VehicleParams>; Body: Static<typeof NewServiceRecordBody> }>(
    "/vehicles/:vehicleId/services",
    {
      onRequest: [app.requireSession],
      schema: {
        params: VehicleParams,
        body: NewServiceRecordBody,
        response: {
          [SUCCESS_STATUS.ok]: ServiceRecordSchema,
          [SUCCESS_STATUS.created]: ServiceRecordSchema,
        },
      },
    },
    ServiceRecordController.create
  );
  app.post<{ Params: Static<typeof VehicleParams>; Body: Static<typeof ServiceSearchBody> }>(
    "/vehicles/:vehicleId/services/search",
    {
      onRequest: [app.requireSession],
      schema: {
        params: VehicleParams,
        body: ServiceSearchBody,
        response: { [SUCCESS_STATUS.ok]: VehicleRecordsPageSchema },
      },
    },
    ServiceRecordController.search
  );
  app.get<{ Params: Static<typeof ServiceParams> }>(
    "/vehicles/:vehicleId/services/:serviceId",
    {
      onRequest: [app.requireSession],
      schema: { params: ServiceParams, response: { [SUCCESS_STATUS.ok]: ServiceRecordSchema } },
    },
    ServiceRecordController.get
  );
  app.put<{ Params: Static<typeof ServiceParams>; Body: Static<typeof ServiceRecordBody> }>(
    "/vehicles/:vehicleId/services/:serviceId",
    {
      onRequest: [app.requireSession],
      schema: {
        params: ServiceParams,
        body: ServiceRecordBody,
        response: { [SUCCESS_STATUS.ok]: ServiceRecordSchema },
      },
    },
    ServiceRecordController.update
  );
  app.delete<{ Params: Static<typeof ServiceParams> }>(
    "/vehicles/:vehicleId/services/:serviceId",
    { onRequest: [app.requireSession], schema: { params: ServiceParams } },
    ServiceRecordController.delete
  );
  done();
}
