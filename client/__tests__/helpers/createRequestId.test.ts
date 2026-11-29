import { createRequestId } from "@/helpers/createRequestId";

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const fillWith = (value: number): void => {
  jest.spyOn(crypto, "getRandomValues").mockImplementation((array) => {
    if (array instanceof Uint8Array) array.fill(value);
    return array;
  });
};

describe("createRequestId", () => {
  it("should return a lowercase UUID v4", () => {
    expect(createRequestId()).toMatch(UUID_V4);
  });

  it("should return a different value on each call", () => {
    expect(createRequestId()).not.toBe(createRequestId());
  });

  it("should set the version and variant bits with all bytes in 0x00", () => {
    fillWith(0x00);
    expect(createRequestId()).toBe("00000000-0000-4000-8000-000000000000");
  });

  it("should set the version and variant bits with all bytes in 0xff", () => {
    fillWith(0xff);
    expect(createRequestId()).toBe("ffffffff-ffff-4fff-bfff-ffffffffffff");
  });

  it("should not use crypto.randomUUID", () => {
    const randomUUID = jest.fn();
    Object.defineProperty(crypto, "randomUUID", { value: randomUUID, configurable: true });
    createRequestId();
    expect(randomUUID).not.toHaveBeenCalled();
  });
});
