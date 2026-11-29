import type { ApiErrorBody, ApiResult, HttpMethod } from "@/types/api";

import { API_BASE_PATH, API_TIMEOUT_MS } from "@/constants/vars";

const NETWORK_FAILURE = { ok: false, kind: "network" } as const;

const isJson = (response: Response): boolean =>
  response.headers.get("content-type")?.includes("application/json") === true;

const isErrorBody = (value: unknown): value is ApiErrorBody =>
  typeof value === "object" &&
  value !== null &&
  typeof (value as { code?: unknown }).code === "string";

const ApiService = {
  request: async <T>(method: HttpMethod, path: string, body?: unknown): Promise<ApiResult<T>> => {
    let response: Response;
    try {
      response = await fetch(`${API_BASE_PATH}${path}`, {
        method,
        credentials: "same-origin",
        cache: "no-store",
        signal: AbortSignal.timeout(API_TIMEOUT_MS),
        ...(body === undefined
          ? {}
          : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
      });
    } catch {
      return NETWORK_FAILURE;
    }
    if (response.status >= 500) return NETWORK_FAILURE;
    try {
      if (response.status < 400) {
        const data: unknown =
          response.status !== 204 && isJson(response) ? await response.json() : null;
        return { ok: true, status: response.status, data: data as T };
      }
      if (!isJson(response)) return NETWORK_FAILURE;
      const errorBody: unknown = await response.json();
      if (!isErrorBody(errorBody)) return NETWORK_FAILURE;
      return { ok: false, kind: "http", status: response.status, body: errorBody };
    } catch {
      return NETWORK_FAILURE;
    }
  },
};

export default ApiService;
