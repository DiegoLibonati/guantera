import { wrapText } from "@/helpers/wrapText";

const measure = (text: string): number => text.length;

describe("wrapText", () => {
  it.each([
    ["hola mundo cruel", ["hola mundo", "cruel"]],
    ["a\n\nb", ["a", "", "b"]],
    ["abcdefghijklmnop", ["abcdefghij", "klmnop"]],
    ["uno abcdefghijklmnop dos", ["uno", "abcdefghij", "klmnop dos"]],
    ["  sangría", ["  sangría"]],
  ])("should wrap %p", (text, expected) => {
    expect(wrapText(text, 10, measure)).toEqual(expected);
  });

  it("should never return a line wider than maxWidth", () => {
    const text = "Cambio de aceite y filtro de aceite\nsupercalifragilisticoespialidoso fin";
    for (const line of wrapText(text, 10, measure)) {
      expect(measure(line)).toBeLessThanOrEqual(10);
    }
  });

  it("should cut by code point", () => {
    expect(wrapText("€€€", 2, measure)).toEqual(["€€", "€"]);
  });
});
