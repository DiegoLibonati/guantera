import { buildLogbookContent } from "@/helpers/buildLogbookContent";

import { createMockVehicle } from "@tests/__mocks__/vehicle.mock";

const today = "2026-11-28";

describe("buildLogbookContent", () => {
  it("should name the file and build the cover", () => {
    const content = buildLogbookContent(createMockVehicle(), today);
    expect(content.fileName).toBe("guantera-AB123CD.pdf");
    expect(content.cover).toEqual({
      title: "Guantera",
      subtitle: "Libreta de services",
      plate: "AB 123 CD",
      mileage: null,
      downloadedOn: "Descargada el 28/11/2026",
      recordCount: "3 services registrados",
      footer: "Página 1 de 4",
    });
  });

  describe("current mileage on the cover (RN6 of v9)", () => {
    const withMileage = createMockVehicle({ currentMileage: { km: 52300, date: "2026-12-08" } });

    it("should add Kilometraje actual: 52.300 km, al 08/12/2026", () => {
      const content = buildLogbookContent(withMileage, today);
      expect(content.cover.mileage).toBe("Kilometraje actual: 52.300 km, al 08/12/2026");
    });

    it("should leave mileage in null without current mileage, with the rest of the cover of v8", () => {
      const content = buildLogbookContent(createMockVehicle({ currentMileage: null }), today);
      expect(content.cover.mileage).toBeNull();
      expect(content.cover).toEqual({
        title: "Guantera",
        subtitle: "Libreta de services",
        plate: "AB 123 CD",
        mileage: null,
        downloadedOn: "Descargada el 28/11/2026",
        recordCount: "3 services registrados",
        footer: "Página 1 de 4",
      });
    });

    it("should not change the pages, the file name nor totalPages", () => {
      const without = buildLogbookContent(createMockVehicle(), today);
      const content = buildLogbookContent(withMileage, today);
      expect(content.pages).toEqual(without.pages);
      expect(content.fileName).toBe(without.fileName);
      expect(content.totalPages).toBe(without.totalPages);
      expect({ ...content.cover, mileage: null }).toEqual(without.cover);
    });
  });

  it("should build one page per record in the logbook order", () => {
    const content = buildLogbookContent(createMockVehicle(), today);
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
    const data = createMockVehicle();
    const content = buildLogbookContent({ ...data, records: data.records.slice(0, 1) }, today);
    expect(content.cover.recordCount).toBe("1 service registrado");
    expect(content.cover.footer).toBe("Página 1 de 2");
    expect(content.totalPages).toBe(2);
  });

  it("should renumber when a record is removed", () => {
    const data = createMockVehicle();
    const content = buildLogbookContent(
      { ...data, records: data.records.filter((record) => record.km !== 30000) },
      today
    );
    expect(content.pages[0]?.heading).toBe("Service N.º 1");
    expect(content.pages[0]?.km).toBe("45.000 km");
  });
});
