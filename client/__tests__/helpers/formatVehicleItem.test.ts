import { formatVehicleItem } from "@/helpers/formatVehicleItem";

import { createMockVehicleSummary } from "@tests/__mocks__/vehicle.mock";

describe("formatVehicleItem", () => {
  it.each([
    ["123 ABC", 0, "123 ABC · Sin services"],
    ["A 123 BCD", 1, "A 123 BCD · 1 service"],
    ["AB 123 CD", 2, "AB 123 CD · 2 services"],
    ["AB 123 CD", 5, "AB 123 CD · 5 services"],
    ["AB 123 CD", 1000, "AB 123 CD · 1.000 services"],
    ["AB 123 CD", 1234567, "AB 123 CD · 1.234.567 services"],
  ])("should format %p with %p services as %p", (plate, recordCount, expected) => {
    expect(formatVehicleItem(createMockVehicleSummary({ plate, recordCount }))).toBe(expected);
  });
});
