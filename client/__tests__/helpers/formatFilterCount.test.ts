import { formatFilterCount } from "@/helpers/formatFilterCount";

describe("formatFilterCount", () => {
  it.each([
    [1, 2, "Mostrando 1 de 2 services"],
    [2, 12, "Mostrando 2 de 12 services"],
    [1, 1, "Mostrando 1 de 1 service"],
    [2, 1000, "Mostrando 2 de 1.000 services"],
    [1000, 1000, "Mostrando 1.000 de 1.000 services"],
  ])("should format %p of %p as %p (RN15, CL15)", (shown, total, expected) => {
    expect(formatFilterCount(shown, total)).toBe(expected);
  });
});
