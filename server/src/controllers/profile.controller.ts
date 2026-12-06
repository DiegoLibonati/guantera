import type { FastifyReply, FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type { TokenBody } from "@/schemas/account.schema";
import type { EmailChangeBody, PasswordChangeBody, ProfileQuery } from "@/schemas/profile.schema";

import ProfileService from "@/services/profile.service";

import { replyHelper } from "@/helpers/reply.helper";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

const ProfileController = {
  getProfile: async (
    request: FastifyRequest<{ Querystring: Static<typeof ProfileQuery> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const profile = await ProfileService.getProfile(request.account!);
    reply.setSessionCookie(request.sessionToken!);
    await reply.code(SUCCESS_STATUS.ok).send(profile);
  },

  requestEmailChange: async (
    request: FastifyRequest<{ Body: Static<typeof EmailChangeBody> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const result = await ProfileService.requestEmailChange(
      request.account!,
      request.body.email,
      request.body.password,
      request.ip
    );
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(SUCCESS_STATUS.accepted).send(result.value);
  },

  confirmEmailChange: async (
    request: FastifyRequest<{ Body: Static<typeof TokenBody> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const result = await ProfileService.confirmEmailChange(request.body.token, request.ip);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(SUCCESS_STATUS.ok).send(result.value);
  },

  changePassword: async (
    request: FastifyRequest<{ Body: Static<typeof PasswordChangeBody> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const result = await ProfileService.changePassword(
      request.account!,
      request.sessionToken!,
      request.body.password,
      request.body.newPassword,
      request.ip
    );
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(SUCCESS_STATUS.noContent).send();
  },
};

export default ProfileController;
