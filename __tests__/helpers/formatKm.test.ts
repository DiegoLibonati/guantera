import { formatKm } from "@/helpers/formatKm";

describe("formatKm", () => {
  it.each([
    [45000, "45.000 km"],
    [0, "0 km"],
    [1200000, "1.200.000 km"],
  ])("should format %p as %p", (km, expected) => {
    expect(formatKm(km)).toBe(expected);
  });
});
