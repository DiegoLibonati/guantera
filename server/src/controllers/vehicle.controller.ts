import type { FastifyReply, FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type {
  AddVehicleBody,
  MileageBody,
  PlateBody,
  VehicleParams,
} from "@/schemas/vehicle.schema";

import VehicleService from "@/services/vehicle.service";

import { idHelper } from "@/helpers/id.helper";
import { replyHelper } from "@/helpers/reply.helper";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

type AddRequest = FastifyRequest<{ Body: Static<typeof AddVehicleBody> }>;

type VehicleRequest = FastifyRequest<{ Params: Static<typeof VehicleParams> }>;

type PlateRequest = FastifyRequest<{
  Params: Static<typeof VehicleParams>;
  Body: Static<typeof PlateBody>;
}>;

type MileageRequest = FastifyRequest<{
  Params: Static<typeof VehicleParams>;
  Body: Static<typeof MileageBody>;
}>;

const VehicleController = {
  getVehicle: async (request: VehicleRequest, reply: FastifyReply): Promise<void> => {
    const vehicleId = idHelper.parseId(request.params.vehicleId);
    if (vehicleId === null) {
      await replyHelper.sendInvalidPayload(reply);
      return;
    }
    const result = await VehicleService.getVehicle(request.account!, vehicleId);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(SUCCESS_STATUS.ok).send(result.value);
  },

  add: async (request: AddRequest, reply: FastifyReply): Promise<void> => {
    const result = await VehicleService.add(
      request.account!,
      request.body.requestId,
      request.body.plate
    );
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply
      .code(result.value.created ? SUCCESS_STATUS.created : SUCCESS_STATUS.ok)
      .send(result.value.vehicle);
  },

  updatePlate: async (request: PlateRequest, reply: FastifyReply): Promise<void> => {
    const vehicleId = idHelper.parseId(request.params.vehicleId);
    if (vehicleId === null) {
      await replyHelper.sendInvalidPayload(reply);
      return;
    }
    const result = await VehicleService.updatePlate(
      request.account!,
      vehicleId,
      request.body.plate
    );
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(SUCCESS_STATUS.ok).send(result.value);
  },

  updateMileage: async (request: MileageRequest, reply: FastifyReply): Promise<void> => {
    const vehicleId = idHelper.parseId(request.params.vehicleId);
    if (vehicleId === null) {
      await replyHelper.sendInvalidPayload(reply);
      return;
    }
    const result = await VehicleService.updateMileage(request.account!, vehicleId, request.body);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(SUCCESS_STATUS.ok).send(result.value);
  },

  delete: async (request: VehicleRequest, reply: FastifyReply): Promise<void> => {
    const vehicleId = idHelper.parseId(request.params.vehicleId);
    if (vehicleId === null) {
      await replyHelper.sendInvalidPayload(reply);
      return;
    }
    await VehicleService.delete(request.account!, vehicleId);
    await reply.code(SUCCESS_STATUS.noContent).send();
  },
};

export default VehicleController;
