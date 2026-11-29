import type { FastifyReply, FastifyRequest } from "fastify";
import type { Static } from "typebox";
import type { CredentialsBody } from "@/schemas/session.schema";

import SessionService from "@/services/session.service";

import { replyHelper } from "@/helpers/reply.helper";
import { sessionCookieHelper } from "@/helpers/session_cookie.helper";

import { env } from "@/configs/env.config";

const SessionController = {
  login: async (
    request: FastifyRequest<{ Body: Static<typeof CredentialsBody> }>,
    reply: FastifyReply
  ): Promise<void> => {
    const result = await SessionService.login(
      request.body.email,
      request.body.password,
      request.ip
    );
    if (!result.ok) {
      await replyHelper.sendFailure(reply, result);
      return;
    }
    reply.setSessionCookie(result.value.sessionToken);
    await reply.code(200).send({ email: result.value.email });
  },

  logout: async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    await SessionService.logout(sessionCookieHelper.readToken(request.cookies, env.COOKIE_SECURE));
    reply.clearSessionCookie();
    await reply.code(204).send();
  },
};

export default SessionController;
