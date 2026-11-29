import ApiService from "@/services/apiService";

interface FakeResponse {
  status: number;
  headers: { get: (name: string) => string | null };
  json: jest.Mock;
}

const jsonResponse = (status: number, body: unknown): FakeResponse => ({
  status,
  headers: {
    get: (name) =>
      name.toLowerCase() === "content-type" ? "application/json; charset=utf-8" : null,
  },
  json: jest.fn().mockResolvedValue(body),
});

const emptyResponse = (status: number): FakeResponse => ({
  status,
  headers: { get: () => null },
  json: jest.fn().mockRejectedValue(new SyntaxError("Unexpected end of JSON input")),
});

let fetchMock: jest.Mock;

beforeEach(() => {
  fetchMock = jest.fn();
  Object.defineProperty(globalThis, "fetch", {
    value: fetchMock,
    writable: true,
    configurable: true,
  });
});

describe("ApiService.request", () => {
  it("should call fetch with the base path, same-origin credentials, no-store and a signal", async () => {
    const timeoutSpy = jest.spyOn(AbortSignal, "timeout");
    fetchMock.mockResolvedValue(jsonResponse(200, { email: "ana@mail.com", vehicle: null }));

    await ApiService.request("GET", "/me");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/me");
    expect(init.method).toBe("GET");
    expect(init.credentials).toBe("same-origin");
    expect(init.cache).toBe("no-store");
    expect(init.headers).toBeUndefined();
    expect(init.body).toBeUndefined();
    expect(init.signal).toBeInstanceOf(AbortSignal);
    expect(timeoutSpy).toHaveBeenCalledWith(15000);
  });

  it("should send a JSON body with Content-Type", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { id: 42, plate: "AB 123 CD" }));

    await ApiService.request("POST", "/vehicles", { plate: "AB 123 CD" });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(init.headers).toEqual({ "Content-Type": "application/json" });
    expect(init.body).toBe(JSON.stringify({ plate: "AB 123 CD" }));
  });

  it("should return the data of a 200 with JSON", async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { id: 42, plate: "AB 123 CD" }));

    expect(await ApiService.request("POST", "/vehicles", { plate: "AB 123 CD" })).toEqual({
      ok: true,
      status: 200,
      data: { id: 42, plate: "AB 123 CD" },
    });
  });

  it.each([204, 202])(
    "should return data null for a %i without JSON and not read the body",
    async (status) => {
      const response = emptyResponse(status);
      fetchMock.mockResolvedValue(response);

      expect(await ApiService.request("DELETE", "/vehicles/42")).toEqual({
        ok: true,
        status,
        data: null,
      });
      expect(response.json).not.toHaveBeenCalled();
    }
  );

  it("should return the code of a 401 sessionClosed", async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, { code: "sessionClosed" }));

    expect(await ApiService.request("GET", "/me")).toEqual({
      ok: false,
      kind: "http",
      status: 401,
      body: { code: "sessionClosed" },
    });
  });

  it("should keep fields in a 400 invalidFields and email in a 403 emailNotConfirmed", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(400, { code: "invalidFields", fields: { email: "emailInvalid" } })
    );
    fetchMock.mockResolvedValueOnce(
      jsonResponse(403, { code: "emailNotConfirmed", email: "ana@mail.com" })
    );

    expect(await ApiService.request("POST", "/accounts", {})).toEqual({
      ok: false,
      kind: "http",
      status: 400,
      body: { code: "invalidFields", fields: { email: "emailInvalid" } },
    });
    expect(await ApiService.request("POST", "/sessions", {})).toEqual({
      ok: false,
      kind: "http",
      status: 403,
      body: { code: "emailNotConfirmed", email: "ana@mail.com" },
    });
  });

  it.each([
    [
      "a 500",
      (): Promise<FakeResponse> => Promise.resolve(jsonResponse(500, { code: "internal" })),
    ],
    [
      "a 503 unavailable",
      (): Promise<FakeResponse> => Promise.resolve(jsonResponse(503, { code: "unavailable" })),
    ],
    [
      "a 503 emailUnavailable",
      (): Promise<FakeResponse> => Promise.resolve(jsonResponse(503, { code: "emailUnavailable" })),
    ],
    ["a TypeError", (): Promise<FakeResponse> => Promise.reject(new TypeError("Failed to fetch"))],
    [
      "an AbortError",
      (): Promise<FakeResponse> => Promise.reject(new DOMException("aborted", "AbortError")),
    ],
    [
      "a TimeoutError",
      (): Promise<FakeResponse> => Promise.reject(new DOMException("timeout", "TimeoutError")),
    ],
    ["a 4xx without JSON", (): Promise<FakeResponse> => Promise.resolve(emptyResponse(404))],
  ])("should return a network failure for %s", async (_case, outcome) => {
    fetchMock.mockImplementation(outcome);

    expect(await ApiService.request("GET", "/me")).toEqual({ ok: false, kind: "network" });
  });
});
