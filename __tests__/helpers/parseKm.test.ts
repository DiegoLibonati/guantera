import { parseKm } from "@/helpers/parseKm";

describe("parseKm", () => {
  it.each([
    ["45000", 45000],
    ["45.000", 45000],
    ["1.200.000", 1200000],
    ["0", 0],
    ["2.000.000", 2000000],
    [" 45000 ", 45000],
  ])("should accept %p as %p", (raw, expected) => {
    expect(parseKm(raw)).toEqual({ ok: true, value: expected });
  });

  it.each(["2.000.001", "2000001"])("should reject %p with kmTooHigh", (raw) => {
    expect(parseKm(raw)).toEqual({ ok: false, error: "kmTooHigh" });
  });

  it.each(["45,5", "45.5", "4.5000", "-100", "45 000", "abc"])(
    "should reject %p with kmInvalid",
    (raw) => {
      expect(parseKm(raw)).toEqual({ ok: false, error: "kmInvalid" });
    }
  );

  it.each(["", "   "])("should reject %p with kmRequired", (raw) => {
    expect(parseKm(raw)).toEqual({ ok: false, error: "kmRequired" });
  });
});
