import { parseRouteId } from "@/helpers/parseRouteId";

describe("parseRouteId", () => {
  it.each([
    ["1", 1],
    ["42", 42],
    ["9007199254740991", 9007199254740991],
  ])("should parse %p as %p", (value, expected) => {
    expect(parseRouteId(value)).toBe(expected);
  });

  it.each(["", "0", "01", "-1", "1.5", "1e3", " 1", "abc", "9007199254740992"])(
    "should return null for %p",
    (value) => {
      expect(parseRouteId(value)).toBeNull();
    }
  );

  it("should return null when there is no value", () => {
    expect(parseRouteId(undefined)).toBeNull();
  });
});
