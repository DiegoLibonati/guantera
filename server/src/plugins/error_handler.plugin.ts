import type { GuanteraApp } from "@/types/server";

import ActivityLogDAO from "@/daos/activity_log.dao";

import { replyHelper } from "@/helpers/reply.helper";

import { DbUnavailableError } from "@/configs/db.config";

import { ERROR_STATUS } from "@/constants/codes.constant";
import { RETRY_AFTER_SECONDS } from "@/constants/vars.constant";

interface ClientError {
  validation?: unknown;
  statusCode?: number;
  code?: string;
}

const asClientError = (error: unknown): ClientError =>
  typeof error === "object" && error !== null ? error : {};

export const registerErrorHandler = (app: GuanteraApp): void => {
  app.removeContentTypeParser("text/plain");

  app.setErrorHandler(async (error, request, reply) => {
    const details = asClientError(error);
    if (details.code === "FST_ERR_CTP_INVALID_MEDIA_TYPE") {
      return reply.code(ERROR_STATUS.unsupportedMediaType).send({ code: "unsupportedMediaType" });
    }
    if (
      details.validation !== undefined ||
      details.statusCode === 400 ||
      details.statusCode === 413
    ) {
      return replyHelper.sendInvalidPayload(reply);
    }
    if (error instanceof DbUnavailableError) {
      return reply
        .code(ERROR_STATUS.unavailable)
        .header("Retry-After", String(RETRY_AFTER_SECONDS))
        .send({ code: "unavailable" });
    }
    request.log.error({
      err: error,
      reqId: request.id,
      method: request.method,
      route: request.routeOptions.url,
      statusCode: ERROR_STATUS.internal,
    });
    try {
      await ActivityLogDAO.insert("error", null, request.ip);
    } catch {
      request.log.warn({ reqId: request.id }, "No se pudo registrar el error.");
    }
    return reply.code(ERROR_STATUS.internal).send({ code: "internal" });
  });

  app.setNotFoundHandler(async (_request, reply) =>
    reply.code(ERROR_STATUS.notFound).send({ code: "notFound" })
  );
};
