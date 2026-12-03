import { searchHelper } from "@/helpers/search.helper";

import {
  SUPPORTED_CODE_POINT_RANGES,
  SUPPORTED_EXTRA_CODE_POINTS,
} from "@/constants/supported_characters.constant";
import { WORK_DONE_SEARCH_SQL } from "@/constants/vars.constant";

import { runSql } from "@tests/__mocks__/db.mock";

const supportedCharacters = (): string[] => [
  ...SUPPORTED_CODE_POINT_RANGES.flatMap(([from, to]) =>
    Array.from({ length: to - from + 1 }, (_value, index) => String.fromCodePoint(from + index))
  ),
  ...[...SUPPORTED_EXTRA_CODE_POINTS].map((codePoint) => String.fromCodePoint(codePoint)),
];

describe("searchHelper.normalizeSearchText (RN13 de v4)", () => {
  it.each([
    ["Cambio de Batería", "cambio de bateria"],
    ["ÑANDÚ", "nandu"],
    ["Caño", "cano"],
    ["PINGÜINO ÁÉÍÓÚ", "pinguino aeiou"],
    ["Rotación de cubiertas", "rotacion de cubiertas"],
    ["cambio de aceite", "cambio de aceite"],
  ])("convierte %p en %p", (text, expected) => {
    expect(searchHelper.normalizeSearchText(text)).toBe(expected);
  });
});

describe("searchHelper.toSearchTerms (RN13 de v4)", () => {
  it("separa por uno o más espacios, sin palabras vacías", () => {
    expect(searchHelper.toSearchTerms("  aceite   filtro ")).toEqual(["aceite", "filtro"]);
  });

  it("separa igual con tabulaciones y saltos de línea", () => {
    expect(searchHelper.toSearchTerms("aceite\tfiltro\ncorrea")).toEqual([
      "aceite",
      "filtro",
      "correa",
    ]);
  });

  it.each(["", "   ", " "])("no da palabras con %p", (query) => {
    expect(searchHelper.toSearchTerms(query)).toEqual([]);
  });

  it("normaliza cada palabra", () => {
    expect(searchHelper.toSearchTerms("Batería ACEITE Caño")).toEqual([
      "bateria",
      "aceite",
      "cano",
    ]);
  });
});

describe("WORK_DONE_SEARCH_SQL normaliza igual que searchHelper (research R3)", () => {
  it("da lo mismo para los 219 caracteres admitidos y textos de ejemplo, en una sola sentencia", async () => {
    const characters = supportedCharacters();
    const texts = [
      ...characters,
      "Cambio de batería",
      "Caño de escape",
      "Revisión ÑANDÚ Œuvre Æ ß",
      "PINGÜINO Šárka Ÿ Ž",
    ];

    const result = await runSql<{ normalized: string }>(
      `SELECT ${WORK_DONE_SEARCH_SQL} AS normalized FROM unnest($1::text[]) WITH ORDINALITY AS s (work_done, n) ORDER BY n`,
      [texts]
    );

    expect(characters).toHaveLength(219);
    expect(result.rows.map((row) => row.normalized)).toEqual(
      texts.map((text) => searchHelper.normalizeSearchText(text))
    );
  });
});
