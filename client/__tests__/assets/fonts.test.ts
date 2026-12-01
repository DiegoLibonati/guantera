import fontkit from "@pdf-lib/fontkit";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

import barlowSemiCondensedBold from "@/assets/fonts/barlow-semi-condensed-700.ttf?inline";
import interBold from "@/assets/fonts/inter-700.ttf?inline";
import interRegular from "@/assets/fonts/inter-400.ttf?inline";
import interSemiBold from "@/assets/fonts/inter-600.ttf?inline";

import {
  SUPPORTED_CODE_POINT_RANGES,
  SUPPORTED_EXTRA_CODE_POINTS,
} from "@/constants/supportedCharacters";
import { texts } from "@/constants/texts";

type GlyphFont = ReturnType<typeof fontkit.create>;

const FONTS_DIRECTORY = join(__dirname, "../../src/assets/fonts");

const PLATE_CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const openFont = (dataUrl: string): GlyphFont => {
  const base64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  return fontkit.create(new Uint8Array(Buffer.from(base64, "base64")));
};

const supportedCodePoints = (): number[] => {
  const codePoints: number[] = [];
  for (const [start, end] of SUPPORTED_CODE_POINT_RANGES) {
    for (let codePoint = start; codePoint <= end; codePoint += 1) codePoints.push(codePoint);
  }
  return [...codePoints, ...SUPPORTED_EXTRA_CODE_POINTS].filter((codePoint) => codePoint !== 0x0a);
};

const missing = (font: GlyphFont, codePoints: number[]): string[] =>
  codePoints
    .filter((codePoint) => !font.hasGlyphForCodePoint(codePoint))
    .map((codePoint) => codePoint.toString(16));

const codePointsOf = (text: string): number[] => {
  const codePoints = new Set<number>();
  for (const character of text) {
    const codePoint = character.codePointAt(0);
    if (codePoint !== undefined) codePoints.add(codePoint);
  }
  return [...codePoints];
};

describe("fonts", () => {
  it("should import a TTF with ?inline as a data URL, like Vite", () => {
    expect(interRegular.startsWith("data:font/ttf;base64,")).toBe(true);
  });

  it.each([
    ["Inter Regular", interRegular],
    ["Inter SemiBold", interSemiBold],
    ["Inter Bold", interBold],
  ])("should have a glyph in %s for every supported character (R3)", (_name, dataUrl) => {
    expect(missing(openFont(dataUrl), supportedCodePoints())).toEqual([]);
  });

  it.each([
    ["Inter Regular", interRegular],
    ["Inter SemiBold", interSemiBold],
    ["Inter Bold", interBold],
  ])("should have the arrow of ← Mis vehículos in %s", (_name, dataUrl) => {
    expect(openFont(dataUrl).hasGlyphForCodePoint(0x2190)).toBe(true);
  });

  it("should have a glyph in Barlow Semi Condensed Bold for Guantera and every plate character", () => {
    const codePoints = codePointsOf(`${texts.appName} ${PLATE_CHARACTERS}`);
    expect(missing(openFont(barlowSemiCondensedBold), codePoints)).toEqual([]);
  });

  it("should keep Barlow Semi Condensed Bold cut to Guantera and the plates", () => {
    const font = openFont(barlowSemiCondensedBold);
    expect(font.hasGlyphForCodePoint("ñ".codePointAt(0) ?? 0)).toBe(false);
    expect(font.hasGlyphForCodePoint("b".codePointAt(0) ?? 0)).toBe(false);
  });

  it.each(["inter-400", "inter-600", "inter-700", "barlow-semi-condensed-700"])(
    "should have %s.woff2 for the web",
    (name) => {
      expect(existsSync(join(FONTS_DIRECTORY, `${name}.woff2`))).toBe(true);
    }
  );

  it.each(["OFL-Inter.txt", "OFL-Barlow.txt"])("should ship the license %s", (name) => {
    expect(existsSync(join(FONTS_DIRECTORY, name))).toBe(true);
  });

  it("should not ship Newsreader anymore", () => {
    const files = readdirSync(FONTS_DIRECTORY).filter((name) =>
      name.toLowerCase().includes("newsreader")
    );
    expect(files).toEqual([]);
  });
});
