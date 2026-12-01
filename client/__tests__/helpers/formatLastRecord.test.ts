import { formatLastRecord } from "@/helpers/formatLastRecord";

describe("formatLastRecord", () => {
  it("should format the date and the km of the last service (RN12)", () => {
    expect(formatLastRecord({ date: "2026-03-15", km: 45000 })).toBe(
      "Último: 15/03/2026 · 45.000 km"
    );
  });

  it("should group thousands from 1.000.000 km", () => {
    expect(formatLastRecord({ date: "2026-01-10", km: 1200000 })).toBe(
      "Último: 10/01/2026 · 1.200.000 km"
    );
  });
});
