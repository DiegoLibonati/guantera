import { parsePlate } from "@/helpers/parsePlate";

describe("parsePlate", () => {
  it.each([
    ["ab-123-cd", "AB 123 CD"],
    ["ab123cd", "AB 123 CD"],
    ["A B-123 CD", "AB 123 CD"],
    ["AB 123 CD", "AB 123 CD"],
    ["  ab123cd  ", "AB 123 CD"],
    ["abc123", "ABC 123"],
    ["a 123 bcd", "A 123 BCD"],
    ["123abc", "123 ABC"],
  ])("should accept %p as %p", (raw, expected) => {
    expect(parsePlate(raw)).toEqual({ ok: true, value: expected });
  });

  it.each([
    "AB 12 CD",
    "AB.123.CD",
    "AB/123/CD",
    "ÑB 123 CD",
    "ÁB 123 CD",
    "ß123cd",
    "ABC-1234",
    "",
    "   ",
  ])("should reject %p with plateInvalid", (raw) => {
    expect(parsePlate(raw)).toEqual({ ok: false, error: "plateInvalid" });
  });
});
