import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";

import PlatePage from "@/pages/PlatePage/PlatePage";

import VehicleService from "@/services/vehicleService";

import { renderWithProvider } from "@tests/__mocks__/render.mock";
import { apiNetworkError, apiOk, createMockMe, deferred } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const plateInvalid =
  "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC.";

const renderPage = async (): Promise<RenderResult> => {
  const result = renderWithProvider(<PlatePage />);
  await screen.findByRole("heading", { level: 1, name: "Ingresá la patente de tu vehículo" });
  await act(async () => {
    await Promise.resolve();
  });
  return result;
};

describe("PlatePage", () => {
  beforeEach(() => {
    mockedService.getMe.mockResolvedValue(apiOk(createMockMe(null)));
  });

  describe("rendering", () => {
    it("should focus the heading on mount", async () => {
      await renderPage();
      expect(
        screen.getByRole("heading", { level: 1, name: "Ingresá la patente de tu vehículo" })
      ).toHaveFocus();
    });

    it("should configure the plate field", async () => {
      await renderPage();
      const input = screen.getByLabelText("Patente");
      expect(input).toHaveAttribute("autocapitalize", "characters");
      expect(input).toHaveAttribute("autocorrect", "off");
      expect(input).toHaveAttribute("spellcheck", "false");
      expect(input).toHaveAttribute("autocomplete", "off");
    });

    it("should have Guardar and no Cargar service nor Cancelar", async () => {
      await renderPage();
      expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Cargar service" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument();
    });

    it("should show the session email under the heading", async () => {
      await renderPage();
      expect(await screen.findByText("Entraste como ana@mail.com")).toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("behavior", () => {
    it.each(["AB 12 CD", ""])("should reject %p without saving", async (plate) => {
      await renderPage();
      const user = userEvent.setup();
      const input = screen.getByLabelText("Patente");
      if (plate !== "") await user.type(input, plate);
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(screen.getByText(plateInvalid)).toBeInTheDocument();
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveFocus();
      expect(mockedService.registerPlate).not.toHaveBeenCalled();
    });

    it("should save a valid plate formatted", async () => {
      mockedService.registerPlate.mockResolvedValue(apiOk({ id: 42, plate: "AB 123 CD" }));
      await renderPage();
      const user = userEvent.setup();
      await user.type(screen.getByLabelText("Patente"), "ab-123-cd");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(mockedService.registerPlate).toHaveBeenCalledWith("AB 123 CD");
      expect(screen.queryByText(plateInvalid)).not.toBeInTheDocument();
    });

    it("should show Guardando… and ignore another tap while waiting", async () => {
      const pending = deferred<ApiResult<{ id: number; plate: string }>>();
      mockedService.registerPlate.mockReturnValue(pending.promise);
      const { container } = await renderPage();
      const user = userEvent.setup();
      await user.type(screen.getByLabelText("Patente"), "AB 123 CD");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      const button = screen.getByRole("button", { name: "Guardando…" });
      expect(button).toHaveAttribute("aria-disabled", "true");
      await user.click(button);
      expect(mockedService.registerPlate).toHaveBeenCalledTimes(1);
      expect(await axe(container)).toHaveNoViolations();
      await act(async () => {
        pending.resolve(apiOk({ id: 42, plate: "AB 123 CD" }));
        await pending.promise;
      });
    });

    it("should show saveError and keep the plate without connection", async () => {
      mockedService.registerPlate.mockResolvedValue(apiNetworkError());
      await renderPage();
      const user = userEvent.setup();
      await user.type(screen.getByLabelText("Patente"), "AB 123 CD");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent(
          "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
        );
      });
      expect(screen.getByLabelText("Patente")).toHaveValue("AB 123 CD");
      expect(screen.getByRole("button", { name: "Guardar" })).not.toHaveAttribute("aria-disabled");
    });
  });

  describe("vehicle deleted elsewhere", () => {
    it("should show vehicleDeletedElsewhere in an alert and keep asking for the plate (escenario 4)", async () => {
      renderWithProvider(<PlatePage />, [
        { pathname: "/", state: { notice: "vehicleDeletedElsewhere" } },
      ]);
      expect(
        await screen.findByText("Este vehículo fue eliminado desde otro dispositivo.")
      ).toHaveAttribute("role", "alert");
      expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
    });
  });

  describe("arrival notice cleared", () => {
    it("should clear vehicleDeletedElsewhere when the owner saves a plate", async () => {
      mockedService.registerPlate.mockResolvedValue(apiNetworkError());
      renderWithProvider(<PlatePage />, [
        { pathname: "/", state: { notice: "vehicleDeletedElsewhere" } },
      ]);
      await screen.findByText("Este vehículo fue eliminado desde otro dispositivo.");
      const user = userEvent.setup();
      await user.type(screen.getByLabelText("Patente"), "AB 123 CD");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      await waitFor(() => {
        expect(
          screen.queryByText("Este vehículo fue eliminado desde otro dispositivo.")
        ).not.toBeInTheDocument();
      });
    });
  });
});
