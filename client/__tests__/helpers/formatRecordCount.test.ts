import { formatRecordCount } from "@/helpers/formatRecordCount";

describe("formatRecordCount", () => {
  it.each([
    [0, "Sin services"],
    [1, "1 service"],
    [2, "2 services"],
    [5, "5 services"],
    [1000, "1.000 services"],
  ])("should format %p as %p (RN7)", (count, expected) => {
    expect(formatRecordCount(count)).toBe(expected);
  });
});
