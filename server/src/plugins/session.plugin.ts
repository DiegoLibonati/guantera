import type { FastifyReply } from "fastify";
import type { GuanteraApp } from "@/types/server";

import SessionDAO from "@/daos/session.dao";

import { sessionCookieHelper } from "@/helpers/session_cookie.helper";
import { tokenHelper } from "@/helpers/token.helper";

import { env } from "@/configs/env.config";

import { ERROR_CODES, ERROR_STATUS } from "@/constants/codes.constant";

const cookieName = sessionCookieHelper.cookieName(env.COOKIE_SECURE);

export const registerSession = (app: GuanteraApp): void => {
  app.decorateRequest("account", null);
  app.decorateRequest("sessionToken", null);

  app.decorateReply("setSessionCookie", function (this: FastifyReply, token: string): void {
    this.setCookie(cookieName, token, sessionCookieHelper.cookieOptions(env.COOKIE_SECURE));
  });

  app.decorateReply("clearSessionCookie", function (this: FastifyReply): void {
    const { httpOnly, secure, sameSite, path } = sessionCookieHelper.cookieOptions(
      env.COOKIE_SECURE
    );
    this.clearCookie(cookieName, { httpOnly, secure, sameSite, path });
  });

  app.decorate("requireSession", async (request, reply) => {
    const token = sessionCookieHelper.readToken(request.cookies, env.COOKIE_SECURE);
    if (token === null) {
      return reply.code(ERROR_STATUS.noSession).send({ code: ERROR_CODES.noSession });
    }
    const session = await SessionDAO.touch(tokenHelper.hashToken(token));
    if (session === null) {
      return reply.code(ERROR_STATUS.sessionClosed).send({ code: ERROR_CODES.sessionClosed });
    }
    request.account = { id: session.accountId, email: session.email };
    request.sessionToken = token;
  });
};
