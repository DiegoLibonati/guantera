import cookie from "@fastify/cookie";
import underPressure from "@fastify/under-pressure";
import Fastify, { LogController } from "fastify";

import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import type { GuanteraApp } from "@/types/server";

import accountRoutes from "@/routes/account.route";
import healthRoutes from "@/routes/health.route";
import meRoutes from "@/routes/me.route";
import passwordResetRoutes from "@/routes/password_reset.route";
import profileRoutes from "@/routes/profile.route";
import serviceRecordRoutes from "@/routes/service_record.route";
import sessionRoutes from "@/routes/session.route";
import vehicleRoutes from "@/routes/vehicle.route";

import { registerErrorHandler } from "@/plugins/error_handler.plugin";
import { registerOriginCheck } from "@/plugins/origin.plugin";
import { registerSession } from "@/plugins/session.plugin";

import { env } from "@/configs/env.config";

import { ERROR_CODES, ERROR_STATUS } from "@/constants/codes.constant";
import {
  BODY_LIMIT_BYTES,
  KEEP_ALIVE_TIMEOUT_MS,
  MAX_EVENT_LOOP_DELAY_MS,
  MAX_EVENT_LOOP_UTILIZATION,
  REQUEST_TIMEOUT_MS,
  RETRY_AFTER_SECONDS,
} from "@/constants/vars.constant";

export const buildApp = (): GuanteraApp => {
  const app = Fastify({
    logger: {
      level: env.NODE_ENV === "test" ? "silent" : "warn",
      redact: ["req.headers.cookie", "res.headers['set-cookie']"],
    },
    logController: new LogController({ disableRequestLogging: true }),
    trustProxy: (_address: string, hop: number) => hop < env.TRUST_PROXY_HOPS,
    bodyLimit: BODY_LIMIT_BYTES,
    requestTimeout: REQUEST_TIMEOUT_MS,
    keepAliveTimeout: KEEP_ALIVE_TIMEOUT_MS,
    return503OnClosing: true,
    ajv: {
      customOptions: { removeAdditional: false, coerceTypes: false, useDefaults: false },
    },
  }).withTypeProvider<TypeBoxTypeProvider>();

  void app.register(cookie);
  void app.register(underPressure, {
    maxEventLoopDelay: MAX_EVENT_LOOP_DELAY_MS,
    maxEventLoopUtilization: MAX_EVENT_LOOP_UTILIZATION,
    retryAfter: RETRY_AFTER_SECONDS,
    pressureHandler: (_request, reply) => {
      void reply
        .code(ERROR_STATUS.unavailable)
        .header("Retry-After", String(RETRY_AFTER_SECONDS))
        .send({ code: ERROR_CODES.unavailable });
    },
  });

  app.addHook("onSend", async (request, reply, payload) => {
    if (request.url.startsWith("/api/")) void reply.header("Cache-Control", "no-store");
    return payload;
  });

  registerOriginCheck(app);
  registerSession(app);
  registerErrorHandler(app);

  void app.register(healthRoutes, { prefix: "/api" });
  void app.register(meRoutes, { prefix: "/api" });
  void app.register(accountRoutes, { prefix: "/api" });
  void app.register(sessionRoutes, { prefix: "/api" });
  void app.register(vehicleRoutes, { prefix: "/api" });
  void app.register(serviceRecordRoutes, { prefix: "/api" });
  void app.register(passwordResetRoutes, { prefix: "/api" });
  void app.register(profileRoutes, { prefix: "/api" });

  return app;
};
