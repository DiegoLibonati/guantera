import { getToday } from "@/helpers/getToday";

describe("getToday", () => {
  it("should use the local date, not UTC", () => {
    expect(getToday(new Date(2026, 10, 28, 23, 30))).toBe("2026-11-28");
  });

  it("should pad month and day", () => {
    expect(getToday(new Date(2026, 0, 5))).toBe("2026-01-05");
  });

  it("should default to the current date", () => {
    jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0) });
    expect(getToday()).toBe("2026-11-28");
    jest.useRealTimers();
  });
});
