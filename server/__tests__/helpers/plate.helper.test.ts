import { plateHelper } from "@/helpers/plate.helper";

describe("plateHelper.isNormalizedPlate", () => {
  it.each(["AB 123 CD", "ABC 123", "A 123 BCD", "123 ABC"])("acepta %p", (plate) => {
    expect(plateHelper.isNormalizedPlate(plate)).toBe(true);
  });

  it.each(["ab 123 cd", "AB123CD", "AB-123-CD", "AB 12 CD", ""])("rechaza %p", (plate) => {
    expect(plateHelper.isNormalizedPlate(plate)).toBe(false);
  });
});
