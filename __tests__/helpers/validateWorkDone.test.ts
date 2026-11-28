import { validateWorkDone } from "@/helpers/validateWorkDone";

import {
  SUPPORTED_CODE_POINT_RANGES,
  SUPPORTED_EXTRA_CODE_POINTS,
} from "@/constants/supportedCharacters";

const supportedCodePoints = (): number[] => {
  const codePoints: number[] = [];
  for (const [start, end] of SUPPORTED_CODE_POINT_RANGES) {
    for (let codePoint = start; codePoint <= end; codePoint += 1) codePoints.push(codePoint);
  }
  return [...codePoints, ...SUPPORTED_EXTRA_CODE_POINTS];
};

describe("validateWorkDone", () => {
  it.each(["", "   \n  "])("should reject %p with workDoneRequired", (value) => {
    expect(validateWorkDone(value)).toEqual({ ok: false, error: "workDoneRequired" });
  });

  it("should trim the text", () => {
    expect(validateWorkDone("  Cambio de aceite y filtro de aceite  ")).toEqual({
      ok: true,
      value: "Cambio de aceite y filtro de aceite",
    });
  });

  it("should accept common Spanish punctuation and symbols", () => {
    const value = "¿Pastillas? Sí — 2 × 1/2 €, 5W-30 «Elaion»";
    expect(validateWorkDone(value)).toEqual({ ok: true, value });
  });

  it("should accept line breaks between characters", () => {
    expect(validateWorkDone("Service de los 30.000\nCambio de correa")).toEqual({
      ok: true,
      value: "Service de los 30.000\nCambio de correa",
    });
  });

  it("should normalize to NFC before validating", () => {
    expect(validateWorkDone("Revisión")).toEqual({ ok: true, value: "Revisión" });
  });

  it.each(["Cambio de aceite 🚗", "Revisión ✓", "Filtro → nuevo", "Ωmega", "★", "中"])(
    "should reject %p with workDoneUnsupportedCharacters",
    (value) => {
      expect(validateWorkDone(value)).toEqual({
        ok: false,
        error: "workDoneUnsupportedCharacters",
      });
    }
  );

  it("should accept every supported character alone", () => {
    const rejected = supportedCodePoints()
      .filter((codePoint) => codePoint !== 0x0a && codePoint !== 0x20 && codePoint !== 0xa0)
      .filter((codePoint) => !validateWorkDone(String.fromCodePoint(codePoint)).ok)
      .map((codePoint) => codePoint.toString(16));
    expect(rejected).toEqual([]);
  });

  it("should accept the spaces and the line break between other characters", () => {
    for (const codePoint of [0x0a, 0x20, 0xa0]) {
      expect(validateWorkDone(`a${String.fromCodePoint(codePoint)}b`).ok).toBe(true);
    }
  });
});
