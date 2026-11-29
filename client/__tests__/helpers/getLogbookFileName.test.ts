import { getLogbookFileName } from "@/helpers/getLogbookFileName";

describe("getLogbookFileName", () => {
  it.each([
    ["AB 123 CD", "guantera-AB123CD.pdf"],
    ["123 ABC", "guantera-123ABC.pdf"],
    ["AC 456 DE", "guantera-AC456DE.pdf"],
  ])("should name the file for %p as %p", (plate, expected) => {
    expect(getLogbookFileName(plate)).toBe(expected);
  });
});
