import { isSupportedCodePoint } from "@/helpers/isSupportedCodePoint";

describe("isSupportedCodePoint", () => {
  it.each([
    ["line break", 0x0a],
    ["space", 0x20],
    ["tilde", 0x7e],
    ["no-break space", 0xa0],
    ["ñ", 0xf1],
    ["ÿ", 0xff],
    ["€", 0x20ac],
    ["—", 0x2014],
    ["Ÿ", 0x0178],
  ])("should accept %s", (_name, codePoint) => {
    expect(isSupportedCodePoint(codePoint)).toBe(true);
  });

  it.each([
    ["tab", 0x09],
    ["delete", 0x7f],
    ["C1 control", 0x80],
    ["C1 control before no-break space", 0x9f],
    ["Ā", 0x100],
    ["Ω", 0x3a9],
    ["→", 0x2192],
    ["🚗", 0x1f697],
  ])("should reject %s", (_name, codePoint) => {
    expect(isSupportedCodePoint(codePoint)).toBe(false);
  });
});
