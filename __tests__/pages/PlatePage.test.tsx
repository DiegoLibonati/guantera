import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { MemoryRouter } from "react-router";

import type { RenderResult } from "@testing-library/react";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import PlatePage from "@/pages/PlatePage/PlatePage";

const renderPage = (): RenderResult => {
  return render(
    <MemoryRouter>
      <GuanteraProvider>
        <PlatePage />
      </GuanteraProvider>
    </MemoryRouter>
  );
};

const plateInvalid =
  "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC.";

describe("PlatePage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe("rendering", () => {
    it("should focus the heading on mount", () => {
      renderPage();
      expect(
        screen.getByRole("heading", { level: 1, name: "Ingresá la patente de tu vehículo" })
      ).toHaveFocus();
    });

    it("should configure the plate field", () => {
      renderPage();
      const input = screen.getByLabelText("Patente");
      expect(input).toHaveAttribute("autocapitalize", "characters");
      expect(input).toHaveAttribute("autocorrect", "off");
      expect(input).toHaveAttribute("spellcheck", "false");
      expect(input).toHaveAttribute("autocomplete", "off");
    });

    it("should have Guardar and no Cargar service nor Cancelar", () => {
      renderPage();
      expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Cargar service" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("behavior", () => {
    it.each(["AB 12 CD", ""])("should reject %p without saving", async (plate) => {
      renderPage();
      const user = userEvent.setup();
      const input = screen.getByLabelText("Patente");
      if (plate !== "") await user.type(input, plate);
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(screen.getByText(plateInvalid)).toBeInTheDocument();
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveFocus();
      expect(localStorage.getItem("guantera")).toBeNull();
    });

    it("should save a valid plate formatted", async () => {
      renderPage();
      const user = userEvent.setup();
      await user.type(screen.getByLabelText("Patente"), "ab-123-cd");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(JSON.parse(localStorage.getItem("guantera") ?? "")).toEqual({
        plate: "AB 123 CD",
        records: [],
        nextId: 1,
      });
      expect(screen.queryByText(plateInvalid)).not.toBeInTheDocument();
    });

    it("should show storageError when saving fails", async () => {
      renderPage();
      const user = userEvent.setup();
      jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new DOMException("", "QuotaExceededError");
      });
      await user.type(screen.getByLabelText("Patente"), "ab-123-cd");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador."
      );
    });
  });
});
