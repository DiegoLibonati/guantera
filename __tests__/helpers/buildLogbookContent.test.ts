import { buildLogbookContent } from "@/helpers/buildLogbookContent";

import { createMockStoredData } from "@tests/__mocks__/storedData.mock";

const today = "2026-11-28";

describe("buildLogbookContent", () => {
  it("should name the file and build the cover", () => {
    const content = buildLogbookContent(createMockStoredData(), today);
    expect(content.fileName).toBe("guantera-AB123CD.pdf");
    expect(content.cover).toEqual({
      title: "Guantera",
      subtitle: "Libreta de services",
      plate: "AB 123 CD",
      downloadedOn: "Descargada el 28/11/2026",
      recordCount: "3 services registrados",
      footer: "Página 1 de 4",
    });
  });

  it("should build one page per record in the logbook order", () => {
    const content = buildLogbookContent(createMockStoredData(), today);
    expect(content.pages).toHaveLength(3);
    expect(content.pages.map((page) => page.heading)).toEqual([
      "Service N.º 1",
      "Service N.º 2",
      "Service N.º 3",
    ]);
    expect(content.pages.map((page) => page.km)).toEqual(["30.000 km", "45.000 km", "45.200 km"]);
    expect(content.pages.map((page) => page.date)).toEqual([
      "10/01/2026",
      "15/03/2026",
      "15/03/2026",
    ]);
    expect(content.pages.map((page) => page.cost)).toEqual(["—", "$ 0,00", "$ 85.000,00"]);
    expect(content.pages[0]?.workDone).toBe("Service de los 30.000\nCambio de correa");
    expect(content.pages.map((page) => page.footer)).toEqual([
      "Página 2 de 4",
      "Página 3 de 4",
      "Página 4 de 4",
    ]);
    expect(content.totalPages).toBe(4);
  });

  it("should use the singular with one record", () => {
    const data = createMockStoredData();
    const content = buildLogbookContent({ ...data, records: data.records.slice(0, 1) }, today);
    expect(content.cover.recordCount).toBe("1 service registrado");
    expect(content.cover.footer).toBe("Página 1 de 2");
    expect(content.totalPages).toBe(2);
  });

  it("should renumber when a record is removed", () => {
    const data = createMockStoredData();
    const content = buildLogbookContent(
      { ...data, records: data.records.filter((record) => record.km !== 30000) },
      today
    );
    expect(content.pages[0]?.heading).toBe("Service N.º 1");
    expect(content.pages[0]?.km).toBe("45.000 km");
  });
});
