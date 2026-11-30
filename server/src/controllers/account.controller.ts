import type { FastifyReply, FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type { CredentialsBody, EmailBody, PasswordBody, TokenBody } from "@/schemas/account.schema";

import AccountService from "@/services/account.service";

import { replyHelper } from "@/helpers/reply.helper";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

const AccountController = {
  createAccount: async (
    request: FastifyRequest<{ Body: Static<typeof CredentialsBody> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const result = await AccountService.createAccount(
      request.body.email,
      request.body.password,
      request.ip
    );
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(SUCCESS_STATUS.created).send(result.value);
  },

  resendConfirmation: async (
    request: FastifyRequest<{ Body: Static<typeof EmailBody> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const result = await AccountService.resendConfirmation(request.body.email, request.ip);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    await reply.code(SUCCESS_STATUS.accepted).send(result.value);
  },

  confirmEmail: async (
    request: FastifyRequest<{ Body: Static<typeof TokenBody> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const result = await AccountService.confirmEmail(request.body.token, request.ip);
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    reply.setSessionCookie(result.value.sessionToken);
    await reply.code(SUCCESS_STATUS.ok).send({ email: result.value.email });
  },

  deleteAccount: async (
    request: FastifyRequest<{ Body: Static<typeof PasswordBody> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const result = await AccountService.deleteAccount(
      request.account!,
      request.body.password,
      request.ip
    );
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    reply.clearSessionCookie();
    await reply.code(SUCCESS_STATUS.noContent).send();
  },
};

export default AccountController;
