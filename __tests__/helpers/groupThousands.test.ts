import { groupThousands } from "@/helpers/groupThousands";

describe("groupThousands", () => {
  it.each([
    [0, "0"],
    [999, "999"],
    [1000, "1.000"],
    [45000, "45.000"],
    [1200000, "1.200.000"],
    [999999999, "999.999.999"],
  ])("should format %p as %p", (value, expected) => {
    expect(groupThousands(value)).toBe(expected);
  });
});
