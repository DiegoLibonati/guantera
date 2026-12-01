import { toIsoDate } from "@/helpers/toIsoDate";

describe("toIsoDate", () => {
  it("should turn DD/MM/AAAA into AAAA-MM-DD", () => {
    expect(toIsoDate("15/03/2026")).toBe("2026-03-15");
  });

  it.each(["", "15/3/2026", "abc", "15-03-2026", " 15/03/2026"])(
    "should give an empty value for %p",
    (value) => {
      expect(toIsoDate(value)).toBe("");
    }
  );

  it.each([
    ["31/12/2099", "2099-12-31"],
    ["31/12/1899", "1899-12-31"],
  ])("should not validate: %p becomes %p (CL19)", (value, expected) => {
    expect(toIsoDate(value)).toBe(expected);
  });
});
