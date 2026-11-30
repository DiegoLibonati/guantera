import type { FastifyReply, FastifyRequest } from "fastify";

import VehicleService from "@/services/vehicle.service";

import { replyHelper } from "@/helpers/reply.helper";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

const MeController = {
  getMe: async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const result = await VehicleService.getMe(request.account!);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    reply.setSessionCookie(request.sessionToken!);
    await reply.code(SUCCESS_STATUS.ok).send(result.value);
  },
};

export default MeController;
