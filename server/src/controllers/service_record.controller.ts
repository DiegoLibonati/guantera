import type { FastifyReply, FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type {
  NewServiceRecordBody,
  ServiceParams,
  ServiceRecordBody,
} from "@/schemas/service_record.schema";
import type { VehicleParams } from "@/schemas/vehicle.schema";

import ServiceRecordService from "@/services/service_record.service";

import { idHelper } from "@/helpers/id.helper";
import { replyHelper } from "@/helpers/reply.helper";

type CreateRequest = FastifyRequest<{
  Params: Static<typeof VehicleParams>;
  Body: Static<typeof NewServiceRecordBody>;
}>;

type UpdateRequest = FastifyRequest<{
  Params: Static<typeof ServiceParams>;
  Body: Static<typeof ServiceRecordBody>;
}>;

type DeleteRequest = FastifyRequest<{ Params: Static<typeof ServiceParams> }>;

const ServiceRecordController = {
  create: async (request: CreateRequest, reply: FastifyReply): Promise<void> => {
    const vehicleId = idHelper.parseId(request.params.vehicleId);
    if (vehicleId === null) {
      await replyHelper.sendInvalidPayload(reply);
      return;
    }
    const { requestId, ...data } = request.body;
    const result = await ServiceRecordService.create(request.account!, vehicleId, requestId, data);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(result.value.created ? 201 : 200).send(result.value.record);
  },

  update: async (request: UpdateRequest, reply: FastifyReply): Promise<void> => {
    const vehicleId = idHelper.parseId(request.params.vehicleId);
    const serviceId = idHelper.parseId(request.params.serviceId);
    if (vehicleId === null || serviceId === null) {
      await replyHelper.sendInvalidPayload(reply);
      return;
    }
    const result = await ServiceRecordService.update(
      request.account!,
      vehicleId,
      serviceId,
      request.body
    );
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(200).send(result.value);
  },

  delete: async (request: DeleteRequest, reply: FastifyReply): Promise<void> => {
    const vehicleId = idHelper.parseId(request.params.vehicleId);
    const serviceId = idHelper.parseId(request.params.serviceId);
    if (vehicleId === null || serviceId === null) {
      await replyHelper.sendInvalidPayload(reply);
      return;
    }
    const result = await ServiceRecordService.delete(request.account!, vehicleId, serviceId);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(204).send();
  },
};

export default ServiceRecordController;
