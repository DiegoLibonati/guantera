import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { MemoryRouter } from "react-router";

import type { RenderResult } from "@testing-library/react";
import type { StoredData } from "@/types/app";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import { GuanteraRouter } from "@/router/GuanteraRouter";

import { createMockStoredData, seedStoredData } from "@tests/__mocks__/storedData.mock";

const renderPage = (initialEntries: string[] = ["/", "/patente/corregir"]): RenderResult => {
  return render(
    <MemoryRouter initialEntries={initialEntries} initialIndex={initialEntries.length - 1}>
      <GuanteraProvider>
        <GuanteraRouter />
      </GuanteraProvider>
    </MemoryRouter>
  );
};

const readKey = (): StoredData => JSON.parse(localStorage.getItem("guantera") ?? "") as StoredData;

const plateInvalid =
  "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC.";

describe("EditPlatePage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("with a vehicle", () => {
    beforeEach(() => {
      seedStoredData(createMockStoredData());
    });

    it("should focus the heading and show the current plate", () => {
      renderPage();
      expect(screen.getByRole("heading", { level: 1, name: "Corregir patente" })).toHaveFocus();
      const input = screen.getByLabelText("Patente");
      expect(input).toHaveValue("AB 123 CD");
      expect(input).toHaveAttribute("autocapitalize", "characters");
      expect(input).toHaveAttribute("autocorrect", "off");
      expect(input).toHaveAttribute("spellcheck", "false");
      expect(input).toHaveAttribute("autocomplete", "off");
    });

    it("should save a valid plate keeping the records", async () => {
      renderPage();
      const user = userEvent.setup();
      const input = screen.getByLabelText("Patente");
      await user.clear(input);
      await user.type(input, "AC 456 DE");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(readKey()).toEqual({ ...createMockStoredData(), plate: "AC 456 DE" });
      expect(screen.getByRole("heading", { level: 1, name: "AC 456 DE" })).toBeInTheDocument();
    });

    it("should reject an invalid plate without changing anything", async () => {
      renderPage();
      const user = userEvent.setup();
      const input = screen.getByLabelText("Patente");
      await user.clear(input);
      await user.type(input, "AB 12 CD");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(screen.getByText(plateInvalid)).toBeInTheDocument();
      expect(input).toHaveFocus();
      expect(readKey()).toEqual(createMockStoredData());
    });

    it("should not change anything with Cancelar", async () => {
      renderPage();
      const user = userEvent.setup();
      const input = screen.getByLabelText("Patente");
      await user.clear(input);
      await user.type(input, "AC 456 DE");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(readKey()).toEqual(createMockStoredData());
    });

    it("should show storageError when saving fails", async () => {
      renderPage();
      const user = userEvent.setup();
      const input = screen.getByLabelText("Patente");
      await user.clear(input);
      await user.type(input, "AC 456 DE");
      jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new DOMException("", "QuotaExceededError");
      });
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador."
      );
      expect(readKey()).toEqual(createMockStoredData());
    });

    it("should go home when opened directly", async () => {
      renderPage(["/patente/corregir"]);
      const user = userEvent.setup();
      const input = screen.getByLabelText("Patente");
      await user.clear(input);
      await user.type(input, "AC 456 DE");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(screen.getByRole("heading", { level: 1, name: "AC 456 DE" })).toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("without a vehicle", () => {
    it("should redirect to P1", () => {
      renderPage();
      expect(
        screen.getByRole("heading", { level: 1, name: "Ingresá la patente de tu vehículo" })
      ).toBeInTheDocument();
    });
  });
});
