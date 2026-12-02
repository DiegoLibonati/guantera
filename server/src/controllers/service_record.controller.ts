import type { FastifyReply, FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type {
  NewServiceRecordBody,
  ServiceParams,
  ServiceRecordBody,
  ServiceSearchBody,
} from "@/schemas/service_record.schema";
import type { VehicleParams } from "@/schemas/vehicle.schema";

import ServiceRecordService from "@/services/service_record.service";

import { idHelper } from "@/helpers/id.helper";
import { replyHelper } from "@/helpers/reply.helper";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

type CreateRequest = FastifyRequest<{
  Params: Static<typeof VehicleParams>;
  Body: Static<typeof NewServiceRecordBody>;
}>;

type UpdateRequest = FastifyRequest<{
  Params: Static<typeof ServiceParams>;
  Body: Static<typeof ServiceRecordBody>;
}>;

type ServiceRequest = FastifyRequest<{ Params: Static<typeof ServiceParams> }>;

type SearchRequest = FastifyRequest<{
  Params: Static<typeof VehicleParams>;
  Body: Static<typeof ServiceSearchBody>;
}>;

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
    await reply
      .code(result.value.created ? SUCCESS_STATUS.created : SUCCESS_STATUS.ok)
      .send(result.value.record);
  },

  search: async (request: SearchRequest, reply: FastifyReply): Promise<void> => {
    const vehicleId = idHelper.parseId(request.params.vehicleId);
    if (vehicleId === null) {
      await replyHelper.sendInvalidPayload(reply);
      return;
    }
    const result = await ServiceRecordService.search(request.account!, vehicleId, request.body);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(SUCCESS_STATUS.ok).send(result.value);
  },

  get: async (request: ServiceRequest, reply: FastifyReply): Promise<void> => {
    const vehicleId = idHelper.parseId(request.params.vehicleId);
    const serviceId = idHelper.parseId(request.params.serviceId);
    if (vehicleId === null || serviceId === null) {
      await replyHelper.sendInvalidPayload(reply);
      return;
    }
    const result = await ServiceRecordService.get(request.account!, vehicleId, serviceId);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(SUCCESS_STATUS.ok).send(result.value);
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
    await reply.code(SUCCESS_STATUS.ok).send(result.value);
  },

  delete: async (request: ServiceRequest, reply: FastifyReply): Promise<void> => {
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
    await reply.code(SUCCESS_STATUS.noContent).send();
  },
};

export default ServiceRecordController;
