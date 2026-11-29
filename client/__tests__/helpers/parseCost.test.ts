import { parseCost } from "@/helpers/parseCost";

describe("parseCost", () => {
  it.each([
    ["85000", 8500000],
    ["85000,5", 8500050],
    ["85000.50", 8500050],
    ["85.000,50", 8500050],
    ["$85.000,50", 8500050],
    ["$ 85.000", 8500000],
    ["0", 0],
    ["1.234.56", 123456],
    ["999.999.999,99", 99999999999],
    ["$ 85.000,00", 8500000],
  ])("should accept %p as %p cents", (raw, expected) => {
    expect(parseCost(raw)).toEqual({ ok: true, value: expected });
  });

  it.each(["", "  "])("should return null without error for %p", (raw) => {
    expect(parseCost(raw)).toEqual({ ok: true, value: null });
  });

  it.each(["85000,555", "85,000", "-500", "85 000", "$", ",50", "85.", "abc"])(
    "should reject %p with costInvalid",
    (raw) => {
      expect(parseCost(raw)).toEqual({ ok: false, error: "costInvalid" });
    }
  );

  it.each(["1.000.000.000", "1000000000"])("should reject %p with costTooHigh", (raw) => {
    expect(parseCost(raw)).toEqual({ ok: false, error: "costTooHigh" });
  });
});
