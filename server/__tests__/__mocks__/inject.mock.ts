import type { LightMyRequestResponse } from "fastify";
import type { GuanteraApp } from "@/types/server";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export const send = (
  app: GuanteraApp,
  method: Method,
  url: string,
  cookie?: string,
  payload?: unknown
): Promise<LightMyRequestResponse> =>
  app.inject({
    method,
    url,
    headers: {
      ...(payload === undefined ? {} : { "content-type": "application/json" }),
      ...(cookie ? { cookie } : {}),
    },
    ...(payload === undefined ? {} : { payload: JSON.stringify(payload) }),
  });
