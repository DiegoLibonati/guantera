import { texts } from "@/constants/texts";

describe("texts", () => {
  describe("messages", () => {
    it.each([
      [
        "plateInvalid",
        "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC.",
      ],
      ["dateRequired", "Ingresá la fecha del service."],
      ["dateInvalid", "La fecha no es válida. Usá el formato DD/MM/AAAA."],
      ["dateFuture", "La fecha no puede ser posterior a hoy."],
      ["kmRequired", "Ingresá el kilometraje."],
      ["kmInvalid", "El kilometraje tiene que ser un número entero, sin decimales."],
      ["kmTooHigh", "El kilometraje no puede superar los 2.000.000 km."],
      ["workDoneRequired", "Ingresá qué se hizo."],
      ["workDoneMaxChars", "Máximo 500 caracteres."],
      ["workDoneMaxLines", "Máximo 20 renglones."],
      [
        "workDoneUnsupportedCharacters",
        "Sacá los emojis o símbolos especiales: no se pueden poner en la libreta.",
      ],
      ["costInvalid", "El costo tiene que ser un monto en pesos, con hasta 2 decimales."],
      ["costTooHigh", "El costo no puede superar $ 999.999.999,99."],
      [
        "storageError",
        "No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador.",
      ],
      ["emptyList", "Todavía no cargaste ningún service."],
      [
        "storageNotice",
        "Tus datos se guardan solo en este dispositivo. Descargá la libreta para tener una copia.",
      ],
      ["building", "Armando la libreta…"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });
  });

  describe("titles, fields and buttons", () => {
    it.each([
      ["appName", "Guantera"],
      ["logbookSubtitle", "Libreta de services"],
      ["plateTitle", "Ingresá la patente de tu vehículo"],
      ["plateLabel", "Patente"],
      ["save", "Guardar"],
      ["cancel", "Cancelar"],
      ["edit", "Editar"],
      ["delete", "Eliminar"],
      ["addRecord", "Cargar service"],
      ["downloadLogbook", "Descargar libreta"],
      ["editPlate", "Corregir patente"],
      ["deleteVehicle", "Eliminar vehículo"],
      ["formTitleNew", "Cargar service"],
      ["formTitleEdit", "Editar service"],
      ["dateLabel", "Fecha"],
      ["dateHint", "DD/MM/AAAA"],
      ["kmLabel", "Kilometraje"],
      ["workDoneLabel", "Qué se hizo"],
      ["costLabel", "Costo (opcional)"],
      ["fieldDate", "Fecha"],
      ["fieldKm", "Kilometraje"],
      ["fieldWorkDone", "Qué se hizo"],
      ["fieldCost", "Costo"],
      ["noCost", "—"],
    ] as const)("should have the exact text for %s", (key, expected) => {
      expect(texts[key]).toBe(expected);
    });
  });

  describe("special characters", () => {
    it("should end building with the ellipsis character", () => {
      expect(texts.building.endsWith("…")).toBe(true);
    });

    it("should use the em dash for noCost", () => {
      expect(texts.noCost).toBe("—");
    });

    it("should use the masculine ordinal indicator in recordHeading", () => {
      expect(texts.recordHeading(1)).toContain("º");
    });
  });

  describe("functions", () => {
    it("should build recordHeading", () => {
      expect(texts.recordHeading(1)).toBe("Service N.º 1");
    });

    it("should build recordCount in singular and plural", () => {
      expect(texts.recordCount(1)).toBe("1 service registrado");
      expect(texts.recordCount(3)).toBe("3 services registrados");
    });

    it("should build downloadedOn", () => {
      expect(texts.downloadedOn("28/11/2026")).toBe("Descargada el 28/11/2026");
    });

    it("should build pageFooter", () => {
      expect(texts.pageFooter(1, 4)).toBe("Página 1 de 4");
    });

    it("should build deleteRecordQuestion", () => {
      expect(texts.deleteRecordQuestion("15/03/2026", "45.000 km")).toBe(
        "¿Eliminar el service del 15/03/2026 a 45.000 km? No se puede deshacer."
      );
    });

    it("should build deleteVehicleQuestion", () => {
      expect(texts.deleteVehicleQuestion("AB 123 CD")).toBe(
        "¿Eliminar el vehículo AB 123 CD y todos sus services? No se puede deshacer. Si querés una copia, descargá la libreta antes."
      );
    });
  });
});
