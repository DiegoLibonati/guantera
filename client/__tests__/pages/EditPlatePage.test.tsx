import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";

import VehicleService from "@/services/vehicleService";

import { renderApp } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockMe,
  deferred,
} from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const plateInvalid =
  "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC.";

const renderPage = async (
  initialEntries: string[] = ["/", "/patente/corregir"]
): Promise<RenderResult> => {
  const result = renderApp(initialEntries);
  await screen.findByRole("heading", { level: 1, name: "Corregir patente" });
  return result;
};

const typePlate = async (plate: string): Promise<void> => {
  const user = userEvent.setup();
  const input = screen.getByLabelText("Patente");
  await user.clear(input);
  await user.type(input, plate);
  await user.click(screen.getByRole("button", { name: "Guardar" }));
};

describe("EditPlatePage", () => {
  describe("with a vehicle", () => {
    beforeEach(() => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
    });

    it("should focus the heading and show the current plate", async () => {
      await renderPage();
      expect(screen.getByRole("heading", { level: 1, name: "Corregir patente" })).toHaveFocus();
      const input = screen.getByLabelText("Patente");
      expect(input).toHaveValue("AB 123 CD");
      expect(input).toHaveAttribute("autocapitalize", "characters");
      expect(input).toHaveAttribute("autocorrect", "off");
      expect(input).toHaveAttribute("spellcheck", "false");
      expect(input).toHaveAttribute("autocomplete", "off");
    });

    it("should save a valid plate and go back", async () => {
      mockedService.updatePlate.mockResolvedValue(apiOk({ id: 42, plate: "AC 456 DE" }));
      await renderPage();
      await typePlate("AC 456 DE");
      expect(mockedService.updatePlate).toHaveBeenCalledWith(42, "AC 456 DE");
      expect(
        await screen.findByRole("heading", { level: 1, name: "AC 456 DE" })
      ).toBeInTheDocument();
    });

    it("should show Guardando… and ignore another tap while waiting", async () => {
      const pending = deferred<ApiResult<{ id: number; plate: string }>>();
      mockedService.updatePlate.mockReturnValue(pending.promise);
      const { container } = await renderPage();
      await typePlate("AC 456 DE");
      const user = userEvent.setup();
      const button = screen.getByRole("button", { name: "Guardando…" });
      expect(button).toHaveAttribute("aria-disabled", "true");
      await user.click(button);
      expect(mockedService.updatePlate).toHaveBeenCalledTimes(1);
      expect(await axe(container)).toHaveNoViolations();
      await act(async () => {
        pending.resolve(apiOk({ id: 42, plate: "AC 456 DE" }));
        await pending.promise;
      });
    });

    it("should reject an invalid plate without calling the API", async () => {
      await renderPage();
      await typePlate("AB 12 CD");
      expect(screen.getByText(plateInvalid)).toBeInTheDocument();
      expect(screen.getByLabelText("Patente")).toHaveFocus();
      expect(mockedService.updatePlate).not.toHaveBeenCalled();
    });

    it("should not change anything with Cancelar", async () => {
      await renderPage();
      const user = userEvent.setup();
      const input = screen.getByLabelText("Patente");
      await user.clear(input);
      await user.type(input, "AC 456 DE");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
      ).toBeInTheDocument();
      expect(mockedService.updatePlate).not.toHaveBeenCalled();
    });

    it("should show saveError and keep what was typed without connection", async () => {
      mockedService.updatePlate.mockResolvedValue(apiNetworkError());
      await renderPage();
      await typePlate("AC 456 DE");
      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent(
          "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
        );
      });
      expect(screen.getByLabelText("Patente")).toHaveValue("AC 456 DE");
    });

    it("should go to P1 with vehicleNotFound", async () => {
      mockedService.updatePlate.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      await renderPage();
      await typePlate("AC 456 DE");
      expect(
        await screen.findByRole("heading", { level: 1, name: "Ingresá la patente de tu vehículo" })
      ).toBeInTheDocument();
    });

    it("should go home when opened directly", async () => {
      mockedService.updatePlate.mockResolvedValue(apiOk({ id: 42, plate: "AC 456 DE" }));
      await renderPage(["/patente/corregir"]);
      await typePlate("AC 456 DE");
      expect(
        await screen.findByRole("heading", { level: 1, name: "AC 456 DE" })
      ).toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("without a vehicle", () => {
    it("should redirect to P1", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(null)));
      renderApp(["/patente/corregir"]);
      expect(
        await screen.findByRole("heading", { level: 1, name: "Ingresá la patente de tu vehículo" })
      ).toBeInTheDocument();
    });
  });

  it("should go to P1 with vehicleDeletedElsewhere", async () => {
    mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
    mockedService.updatePlate.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
    await renderPage();
    await typePlate("AC 456 DE");
    expect(
      await screen.findByText("Este vehículo fue eliminado desde otro dispositivo.")
    ).toHaveAttribute("role", "alert");
  });
});
