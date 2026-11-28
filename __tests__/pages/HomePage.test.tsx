import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { MemoryRouter, Route, Routes } from "react-router";

import type { RenderResult } from "@testing-library/react";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import HomePage from "@/pages/HomePage/HomePage";

import DownloadService from "@/services/downloadService";
import LogbookPdfService from "@/services/logbookPdfService";

import {
  createMockEmptyStoredData,
  createMockStoredData,
  seedStoredData,
} from "@tests/__mocks__/storedData.mock";

jest.mock("@/services/logbookPdfService");
jest.mock("@/services/downloadService");

const renderPage = (): RenderResult => {
  return render(
    <MemoryRouter>
      <GuanteraProvider>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/services/nuevo" element={<p>formulario</p>} />
          <Route path="/patente/corregir" element={<p>corregir</p>} />
        </Routes>
      </GuanteraProvider>
    </MemoryRouter>
  );
};

describe("HomePage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("with an empty vehicle", () => {
    beforeEach(() => {
      seedStoredData(createMockEmptyStoredData());
    });

    it("should focus the plate heading on mount", () => {
      renderPage();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toHaveFocus();
    });

    it("should show the storage notice", () => {
      renderPage();
      expect(
        screen.getByText(
          "Tus datos se guardan solo en este dispositivo. Descargá la libreta para tener una copia."
        )
      ).toBeInTheDocument();
    });

    it("should go to the form with Cargar service", async () => {
      renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Cargar service" }));
      expect(screen.getByText("formulario")).toBeInTheDocument();
    });

    it("should not offer adding another vehicle", () => {
      renderPage();
      const names = screen.getAllByRole("button").map((button) => button.textContent);
      expect(names.some((name) => /agregar|nuevo vehículo|otro vehículo/i.test(name))).toBe(false);
    });

    it("should show the empty list message, no list and the notice", () => {
      renderPage();
      const empty = screen.getByText("Todavía no cargaste ningún service.");
      expect(empty.tagName).toBe("P");
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(
        screen.getByText(
          "Tus datos se guardan solo en este dispositivo. Descargá la libreta para tener una copia."
        )
      ).toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("with records", () => {
    beforeEach(() => {
      seedStoredData(createMockStoredData());
    });

    it("should order the list from the most recent", () => {
      renderPage();
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(items.map((item) => item.querySelector('[id$="-km"]')?.textContent)).toEqual([
        "45.200 km",
        "45.000 km",
        "30.000 km",
      ]);
    });

    it("should show each record in a list item", () => {
      renderPage();
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(items).toHaveLength(3);
      const texts = items.map((item) => item.textContent);
      expect(texts.some((text) => text.includes("45.200 km") && text.includes("$ 85.000,00"))).toBe(
        true
      );
      expect(
        texts.some(
          (text) =>
            text.includes("10/01/2026") &&
            text.includes("Service de los 30.000\nCambio de correa") &&
            text.includes("—")
        )
      ).toBe(true);
      expect(
        texts.some(
          (text) =>
            text.includes("45.000 km") &&
            text.includes("Rotación de cubiertas") &&
            text.includes("$ 0,00")
        )
      ).toBe(true);
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("download", () => {
    it("should show the empty message without records and not build anything", async () => {
      seedStoredData(createMockEmptyStoredData());
      renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      expect(screen.getByRole("status")).toHaveTextContent("Todavía no cargaste ningún service.");
      expect(LogbookPdfService.renderLogbookPdf).not.toHaveBeenCalled();
      expect(DownloadService.downloadFile).not.toHaveBeenCalled();
    });

    it("should build the logbook once and download it", async () => {
      seedStoredData(createMockStoredData());
      const bytes = new Uint8Array([1, 2, 3]);
      let resolvePdf: (value: Uint8Array) => void = () => undefined;
      jest.mocked(LogbookPdfService.renderLogbookPdf).mockImplementation(
        () =>
          new Promise<Uint8Array>((resolve) => {
            resolvePdf = resolve;
          })
      );
      const { container } = renderPage();
      const user = userEvent.setup();
      const button = screen.getByRole("button", { name: "Descargar libreta" });
      expect(screen.getByRole("status")).toHaveTextContent("");

      await user.click(button);
      expect(screen.getByRole("status")).toHaveTextContent("Armando la libreta…");
      expect(button).toHaveAttribute("aria-disabled", "true");
      await waitFor(() => {
        expect(LogbookPdfService.renderLogbookPdf).toHaveBeenCalledTimes(1);
      });
      expect(await axe(container)).toHaveNoViolations();

      await user.click(button);
      expect(LogbookPdfService.renderLogbookPdf).toHaveBeenCalledTimes(1);

      await act(async () => {
        resolvePdf(bytes);
        await Promise.resolve();
      });
      expect(DownloadService.downloadFile).toHaveBeenCalledWith(
        bytes,
        "guantera-AB123CD.pdf",
        "application/pdf"
      );
      expect(button).not.toHaveAttribute("aria-disabled");
      expect(screen.getByRole("status")).toHaveTextContent("");
    });
  });

  describe("delete record", () => {
    beforeEach(() => {
      seedStoredData(createMockStoredData());
    });

    const getItemByKm = (km: string): HTMLElement => {
      const item = within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .find((element) => element.querySelector('[id$="-km"]')?.textContent === km);
      if (!item) throw new Error("sin item");
      return item;
    };

    const question = "¿Eliminar el service del 15/03/2026 a 45.000 km? No se puede deshacer.";

    it("should open the confirmation with the question", async () => {
      renderPage();
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" }));
      const dialog = screen.getByRole("dialog");
      expect(dialog).toHaveAttribute("open");
      expect(dialog).toHaveAccessibleName(question);
    });

    it("should keep the record with Cancelar and focus the opener", async () => {
      renderPage();
      const user = userEvent.setup();
      const opener = within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" });
      await user.click(opener);
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" })
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
      expect(opener).toHaveFocus();
    });

    it("should delete the record with Eliminar and focus the heading", async () => {
      renderPage();
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
      expect(screen.queryByText("45.000 km")).not.toBeInTheDocument();
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(2);
      const stored = JSON.parse(localStorage.getItem("guantera") ?? "") as {
        records: { id: number }[];
        nextId: number;
      };
      expect(stored.records.map((record) => record.id)).toEqual([1, 2]);
      expect(stored.nextId).toBe(4);
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toHaveFocus();
    });

    it("should show storageError and keep the record when saving fails", async () => {
      renderPage();
      const user = userEvent.setup();
      jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new DOMException("", "QuotaExceededError");
      });
      await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador."
      );
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
    });

    it("should have no accessibility violations with the dialog open", async () => {
      const { container } = renderPage();
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" }));
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("vehicle", () => {
    const question =
      "¿Eliminar el vehículo AB 123 CD y todos sus services? No se puede deshacer. Si querés una copia, descargá la libreta antes.";

    it("should go to the plate correction with Corregir patente", async () => {
      seedStoredData(createMockStoredData());
      renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Corregir patente" }));
      expect(screen.getByText("corregir")).toBeInTheDocument();
    });

    it("should open the confirmation with the question", async () => {
      seedStoredData(createMockStoredData());
      renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      const dialog = screen.getByRole("dialog");
      expect(dialog).toHaveAttribute("open");
      expect(dialog).toHaveAccessibleName(question);
    });

    it("should keep everything with Cancelar and focus the opener", async () => {
      seedStoredData(createMockStoredData());
      renderPage();
      const user = userEvent.setup();
      const opener = screen.getByRole("button", { name: "Eliminar vehículo" });
      await user.click(opener);
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" })
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(JSON.parse(localStorage.getItem("guantera") ?? "")).toEqual(createMockStoredData());
      expect(opener).toHaveFocus();
    });

    it("should remove the key with Eliminar", async () => {
      seedStoredData(createMockStoredData());
      renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
      expect(localStorage.getItem("guantera")).toBeNull();
    });

    it("should show storageError and keep the data when removing fails", async () => {
      seedStoredData(createMockStoredData());
      renderPage();
      const user = userEvent.setup();
      jest.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
        throw new DOMException("", "SecurityError");
      });
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador."
      );
      expect(JSON.parse(localStorage.getItem("guantera") ?? "")).toEqual(createMockStoredData());
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
    });

    it("should have exactly the four main buttons, in order", () => {
      seedStoredData(createMockEmptyStoredData());
      renderPage();
      expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual([
        "Cargar service",
        "Descargar libreta",
        "Corregir patente",
        "Eliminar vehículo",
      ]);
    });

    it("should have no accessibility violations with the dialog open", async () => {
      seedStoredData(createMockStoredData());
      const { container } = renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("without a vehicle", () => {
    it("should render nothing", () => {
      renderPage();
      expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    });
  });
});
