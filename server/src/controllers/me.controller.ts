import type { FastifyReply, FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type { MeQuery } from "@/schemas/me.schema";

import VehicleService from "@/services/vehicle.service";

import { idHelper } from "@/helpers/id.helper";
import { replyHelper } from "@/helpers/reply.helper";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

type MeRequest = FastifyRequest<{ Querystring: Static<typeof MeQuery> }>;

const MeController = {
  getMe: async (request: MeRequest, reply: FastifyReply): Promise<void> => {
    const page = request.query.page === undefined ? 1 : idHelper.parseId(request.query.page);
    if (page === null) {
      await replyHelper.sendInvalidPayload(reply);
      return;
    }
    const result = await VehicleService.getMe(request.account!, page);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    reply.setSessionCookie(request.sessionToken!);
    await reply.code(SUCCESS_STATUS.ok).send(result.value);
  },
};

export default MeController;
