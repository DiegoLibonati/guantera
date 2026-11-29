import { workDoneHelper } from "@/helpers/work_done.helper";

describe("caracteres admitidos (misma muestra que el client)", () => {
  it.each([0x0a, 0x20, 0x7e, 0xa0, 0xf1, 0xff, 0x20ac, 0x2014, 0x0178])(
    "acepta 0x%s",
    (codePoint) => {
      expect(workDoneHelper.isSupportedCodePoint(codePoint)).toBe(true);
    }
  );

  it.each([0x09, 0x7f, 0x80, 0x9f, 0x100, 0x3a9, 0x2192, 0x1f697])("rechaza 0x%s", (codePoint) => {
    expect(workDoneHelper.isSupportedCodePoint(codePoint)).toBe(false);
  });
});
