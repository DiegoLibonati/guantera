import { formatDate } from "@/helpers/formatDate";

describe("formatDate", () => {
  it("should format ISO as DD/MM/AAAA", () => {
    expect(formatDate("2026-03-15")).toBe("15/03/2026");
  });

  it("should keep leading zeros", () => {
    expect(formatDate("1900-01-01")).toBe("01/01/1900");
  });
});
