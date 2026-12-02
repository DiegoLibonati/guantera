import { listAddress } from "@/helpers/listAddress";

const { readListView, toListSearch } = listAddress;

describe("listAddress", () => {
  describe("readListView", () => {
    it("should read page 1 without a year from an address without parameters", () => {
      expect(readListView("")).toEqual({ page: 1, year: null });
    });

    it("should read the page and the year", () => {
      expect(readListView("?pagina=5&anio=2019")).toEqual({ page: 5, year: 2019 });
    });

    it("should read them in any order and ignore other parameters", () => {
      expect(readListView("?otro=1&anio=2019&pagina=5")).toEqual({ page: 5, year: 2019 });
    });

    it("should accept the largest page of the server (999.999)", () => {
      expect(readListView("?pagina=999999")).toEqual({ page: 999_999, year: null });
    });

    it.each(["0", "-1", "1.5", "abc", "05", "", "1000000", "1e3"])(
      "should read page 1 from pagina=%s",
      (value) => {
        expect(readListView(`?pagina=${value}`).page).toBe(1);
      }
    );

    it("should accept the years of the server, from 1900 to 9999", () => {
      expect(readListView("?anio=1900").year).toBe(1900);
      expect(readListView("?anio=9999").year).toBe(9999);
    });

    it.each(["1899", "999", "10000", "20a9", "2019.5", ""])(
      "should read no year from anio=%s",
      (value) => {
        expect(readListView(`?anio=${value}`).year).toBeNull();
      }
    );
  });

  describe("toListSearch", () => {
    it("should be empty for page 1 without a year", () => {
      expect(toListSearch({ page: 1, year: null })).toBe("");
    });

    it("should write the page from page 2", () => {
      expect(toListSearch({ page: 2, year: null })).toBe("?pagina=2");
    });

    it("should write the year without the page on page 1", () => {
      expect(toListSearch({ page: 1, year: 2019 })).toBe("?anio=2019");
    });

    it("should write the page and the year", () => {
      expect(toListSearch({ page: 3, year: 2019 })).toBe("?pagina=3&anio=2019");
    });

    it("should read back what it writes", () => {
      const view = { page: 4, year: 2024 };
      expect(readListView(toListSearch(view))).toEqual(view);
    });
  });
});
