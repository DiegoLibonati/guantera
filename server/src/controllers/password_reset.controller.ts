import type { FastifyReply, FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type { EmailBody, NewPasswordBody, TokenBody } from "@/schemas/password_reset.schema";

import PasswordResetService from "@/services/password_reset.service";

import { replyHelper } from "@/helpers/reply.helper";

const PasswordResetController = {
  requestLink: async (
    request: FastifyRequest<{ Body: Static<typeof EmailBody> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const result = await PasswordResetService.requestLink(request.body.email, request.ip);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(202).send();
    void PasswordResetService.deliver(result.value);
  },

  checkLink: async (
    request: FastifyRequest<{ Body: Static<typeof TokenBody> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const result = await PasswordResetService.checkLink(request.body.token);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(204).send();
  },

  resetPassword: async (
    request: FastifyRequest<{ Body: Static<typeof NewPasswordBody> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const result = await PasswordResetService.resetPassword(
      request.body.token,
      request.body.password,
      request.ip
    );
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    reply.clearSessionCookie();
    await reply.code(204).send();
  },
};

export default PasswordResetController;
