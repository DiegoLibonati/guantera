import type { GuanteraApp } from "@/types/server";

import { env } from "@/configs/env.config";

import { ERROR_CODES, ERROR_STATUS } from "@/constants/codes.constant";

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export const registerOriginCheck = (app: GuanteraApp): void => {
  app.addHook("onRequest", async (request, reply) => {
    if (!WRITE_METHODS.has(request.method)) return;
    const origin = request.headers.origin;
    if (origin !== undefined && origin !== env.APP_URL) {
      return reply.code(ERROR_STATUS.forbiddenOrigin).send({ code: ERROR_CODES.forbiddenOrigin });
    }
  });
};
