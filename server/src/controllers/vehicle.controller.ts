import type { FastifyReply, FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type { PlateBody, VehicleParams } from "@/schemas/vehicle.schema";

import VehicleService from "@/services/vehicle.service";

import { idHelper } from "@/helpers/id.helper";
import { replyHelper } from "@/helpers/reply.helper";

type PlateRequest = FastifyRequest<{ Body: Static<typeof PlateBody> }>;

type VehicleRequest = FastifyRequest<{
  Params: Static<typeof VehicleParams>;
  Body: Static<typeof PlateBody>;
}>;

const VehicleController = {
  register: async (request: PlateRequest, reply: FastifyReply): Promise<void> => {
    const result = await VehicleService.register(request.account!, request.body.plate);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(200).send(result.value);
  },

  updatePlate: async (request: VehicleRequest, reply: FastifyReply): Promise<void> => {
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
    await reply.code(200).send(result.value);
  },

  delete: async (
    request: FastifyRequest<{ Params: Static<typeof VehicleParams> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const vehicleId = idHelper.parseId(request.params.vehicleId);
    if (vehicleId === null) {
      await replyHelper.sendInvalidPayload(reply);
      return;
    }
    await VehicleService.delete(request.account!, vehicleId);
    await reply.code(204).send();
  },
};

export default VehicleController;
