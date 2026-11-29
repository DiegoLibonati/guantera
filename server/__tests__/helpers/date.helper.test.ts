import { dateHelper } from "@/helpers/date.helper";

describe("dateHelper.isValidServiceDate", () => {
  const now = new Date("2026-11-28T12:00:00Z");

  it.each(["2026-03-15", "1900-01-01", "2026-11-29"])("acepta %p", (date) => {
    expect(dateHelper.isValidServiceDate(date, now)).toBe(true);
  });

  it.each(["2026-02-30", "15/03/2026", "1899-12-31", "2026-11-30", "2026-3-15"])(
    "rechaza %p",
    (date) => {
      expect(dateHelper.isValidServiceDate(date, now)).toBe(false);
    }
  );

  it("usa la fecha de hoy si no recibe now", () => {
    expect(dateHelper.isValidServiceDate("2026-03-15")).toBe(true);
  });
});
