import type { FastifyReply } from "fastify";
import type { Failure } from "@/types/app";

import { ERROR_CODES, ERROR_STATUS } from "@/constants/codes.constant";

const sendFailure = (reply: FastifyReply, failure: Failure): FastifyReply =>
  reply.code(ERROR_STATUS[failure.code]).send({
    code: failure.code,
    ...(failure.fields === undefined ? {} : { fields: failure.fields }),
    ...(failure.email === undefined ? {} : { email: failure.email }),
  });

const sendInvalidPayload = (reply: FastifyReply): FastifyReply =>
  sendFailure(reply, { ok: false, code: ERROR_CODES.invalidPayload });

export const replyHelper = { sendFailure, sendInvalidPayload };
