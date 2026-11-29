import { idHelper } from "@/helpers/id.helper";

describe("idHelper.parseId", () => {
  it("convierte ids válidos", () => {
    expect(idHelper.parseId("1")).toBe(1);
    expect(idHelper.parseId("9007199254740991")).toBe(9007199254740991);
  });

  it.each(["9007199254740992", "0", "-1", "abc", "1.5", "01", ""])("rechaza %p", (value) => {
    expect(idHelper.parseId(value)).toBeNull();
  });
});
