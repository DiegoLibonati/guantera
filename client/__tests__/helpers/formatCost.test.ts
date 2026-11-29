import { formatCost } from "@/helpers/formatCost";

describe("formatCost", () => {
  it.each([
    [8500000, "$ 85.000,00"],
    [8500050, "$ 85.000,50"],
    [0, "$ 0,00"],
    [123456, "$ 1.234,56"],
    [99999999999, "$ 999.999.999,99"],
    [5, "$ 0,05"],
  ])("should format %p as %p", (cents, expected) => {
    expect(formatCost(cents)).toBe(expected);
  });

  it("should use a regular space after $", () => {
    expect(formatCost(0).charAt(1)).toBe(" ");
  });

  it("should show the dash for null", () => {
    expect(formatCost(null)).toBe("—");
  });
});
