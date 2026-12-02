import { searchTerms } from "@/helpers/searchTerms";

const { normalizeSearchText, toSearchTerms } = searchTerms;

describe("searchTerms", () => {
  describe("normalizeSearchText (CL14 of v4)", () => {
    it.each([
      ["Cambio de Batería", "cambio de bateria"],
      ["ÑANDÚ", "nandu"],
      ["Caño", "cano"],
      ["PINGÜINO ÁÉÍÓÚ", "pinguino aeiou"],
      ["Rotación de cubiertas", "rotacion de cubiertas"],
      ["Pingüino", "pinguino"],
      ["ACEITE", "aceite"],
      ["cambio de aceite", "cambio de aceite"],
    ])("should turn %p into %p", (text, expected) => {
      expect(normalizeSearchText(text)).toBe(expected);
    });
  });

  describe("toSearchTerms (CL1 of v4)", () => {
    it("should split by one or more spaces without empty terms", () => {
      expect(toSearchTerms("  aceite   filtro ")).toEqual(["aceite", "filtro"]);
    });

    it("should split by tabs and line breaks the same way", () => {
      expect(toSearchTerms("aceite\tfiltro\ncorrea")).toEqual(["aceite", "filtro", "correa"]);
    });

    it.each(["", "   ", " "])("should give no terms for %p", (query) => {
      expect(toSearchTerms(query)).toEqual([]);
    });

    it("should normalize each term", () => {
      expect(toSearchTerms("Batería ACEITE Caño")).toEqual(["bateria", "aceite", "cano"]);
    });
  });
});
