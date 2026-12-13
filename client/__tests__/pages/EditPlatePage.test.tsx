import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";

import VehicleService from "@/services/vehicleService";

import { expectAlertMessage, expectNoIcon } from "@tests/__mocks__/icon.mock";
import { renderApp, renderAppStrict } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockMe,
  createMockVehicle,
  deferred,
} from "@tests/__mocks__/vehicle.mock";
import { serveVehicles } from "@tests/__mocks__/vehicleServer.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const plateInvalid =
  "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC.";

const renderPage = async (
  initialEntries: string[] = ["/vehicles/42", "/vehicles/42/edit"]
): Promise<RenderResult> => {
  const result = renderApp(initialEntries);
  await screen.findByRole("dialog", { name: "Corregir patente" });
  return result;
};

const expectClosed = async (): Promise<void> => {
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
};

const expectFocusOnMoreActions = async (): Promise<void> => {
  await waitFor(() => {
    expect(document.getElementById("vehicle-menu-button")).toHaveFocus();
  });
};

const typePlate = async (plate: string): Promise<void> => {
  const user = userEvent.setup();
  const input = screen.getByLabelText("Patente");
  await user.clear(input);
  await user.type(input, plate);
  await user.click(screen.getByRole("button", { name: "Guardar" }));
};

describe("EditPlatePage", () => {
  beforeEach(() => {
    mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
    serveVehicles([
      createMockVehicle(),
      { id: 57, plate: "A 123 BCD", currentMileage: null, records: [] },
    ]);
  });

  describe("with the open vehicle", () => {
    it("should not draw icons in the title, Guardar nor Cancelar (RN2)", async () => {
      await renderPage();
      const dialog = screen.getByRole("dialog");
      expectNoIcon(
        within(dialog).getByRole("heading", { name: "Corregir patente" }),
        within(dialog).getByRole("button", { name: "Guardar" }),
        within(dialog).getByRole("button", { name: "Cancelar" })
      );
    });

    it("should be a window over the vehicle with the plate and the focus in Patente", async () => {
      await renderPage();
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
        page: 1,
        query: "",
        year: null,
      });
      const window = screen.getByRole("dialog", { name: "Corregir patente" });
      expect(
        within(window).getByRole("heading", { level: 2, name: "Corregir patente" })
      ).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      const input = screen.getByLabelText("Patente");
      expect(input).toHaveFocus();
      expect(input).toHaveValue("AB 123 CD");
      expect(input).toHaveAccessibleDescription("Ej.: AB 123 CD");
      expect(input).toHaveAttribute("autocapitalize", "characters");
      expect(input).toHaveAttribute("autocorrect", "off");
      expect(input).toHaveAttribute("spellcheck", "false");
      expect(input).toHaveAttribute("autocomplete", "off");
    });

    it("should save a valid plate, close the window and show Patente corregida.", async () => {
      mockedService.updatePlate.mockResolvedValue(apiOk({ id: 42, plate: "AC 456 DE" }));
      await renderPage();
      await typePlate("AC 456 DE");
      expect(mockedService.updatePlate).toHaveBeenCalledWith(42, "AC 456 DE");
      await expectClosed();
      expect(
        await screen.findByRole("heading", { level: 1, name: "AC 456 DE" })
      ).toBeInTheDocument();
      expect(await screen.findByText("Patente corregida.")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
      await expectFocusOnMoreActions();
      expect(screen.getByRole("button", { name: "Más acciones para AC 456 DE" })).toHaveFocus();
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
      await expectClosed();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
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
      expectAlertMessage(screen.getByRole("alert"), "window__alert");
      expect(screen.getByLabelText("Patente")).toHaveValue("AC 456 DE");
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("the X and Cancelar while saving (CL2, CA11, R7)", () => {
    const address = "/vehicles/42/edit";

    const getClose = (): HTMLElement =>
      within(screen.getByRole("dialog")).getByRole("button", { name: "Cerrar" });
    const getCancel = (): HTMLElement =>
      within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" });

    const renderWaiting = async (
      pending: ReturnType<typeof deferred<ApiResult<{ id: number; plate: string }>>>
    ): Promise<void> => {
      mockedService.updatePlate.mockReturnValue(pending.promise);
      renderAppStrict(["/vehicles/42", address]);
      await screen.findByRole("dialog", { name: "Corregir patente" });
      await typePlate("AC 456 DE");
      const user = userEvent.setup();
      expect(getClose()).toHaveAttribute("aria-disabled", "true");
      expect(getCancel()).toHaveAttribute("aria-disabled", "true");
      await user.click(getClose());
      await user.click(getCancel());
      fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
      expect(screen.getByRole("dialog", { name: "Corregir patente" })).toBeInTheDocument();
      expect(screen.getByTestId("address")).toHaveTextContent(address);
    };

    it("should close with the X like Cancelar and give the focus back to Más acciones (R11, CA7)", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(getClose());
      await expectClosed();
      await expectFocusOnMoreActions();
      expect(screen.getByRole("button", { name: "Más acciones para AB 123 CD" })).toHaveFocus();
    });

    it("should not close while saving, and close with Patente corregida. after saving", async () => {
      const pending = deferred<ApiResult<{ id: number; plate: string }>>();
      await renderWaiting(pending);
      await act(async () => {
        pending.resolve(apiOk({ id: 42, plate: "AC 456 DE" }));
        await pending.promise;
      });
      await expectClosed();
      expect(await screen.findByText("Patente corregida.")).toBeInTheDocument();
    });

    it("should stay open with saveError after a failed save, and close again with the X", async () => {
      const pending = deferred<ApiResult<{ id: number; plate: string }>>();
      await renderWaiting(pending);
      await act(async () => {
        pending.resolve(apiNetworkError());
        await pending.promise;
      });
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
      );
      expect(getClose()).not.toHaveAttribute("aria-disabled");
      expect(getCancel()).not.toHaveAttribute("aria-disabled");
      const user = userEvent.setup();
      await user.click(getClose());
      await expectClosed();
    });
  });

  describe("plate of another vehicle (RN2)", () => {
    it("should show plateTaken in the field and stay in the window (CA10, CL2 de v3)", async () => {
      mockedService.updatePlate.mockResolvedValue(apiHttpError(409, { code: "plateTaken" }));
      const { container } = await renderPage();
      await typePlate("A 123 BCD");
      const input = screen.getByLabelText("Patente");
      const message = await screen.findByText("Ya tenés un vehículo con esa patente.");
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input.getAttribute("aria-describedby")).toContain(message.id);
      expect(input).toHaveFocus();
      expect(input).toHaveValue("A 123 BCD");
      expect(screen.getByRole("dialog", { name: "Corregir patente" })).toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should save the same plate written another way without a message (CL9)", async () => {
      mockedService.updatePlate.mockResolvedValue(apiOk({ id: 57, plate: "A 123 BCD" }));
      await renderPage(["/vehicles/57", "/vehicles/57/edit"]);
      await typePlate("a-123-bcd");
      expect(mockedService.updatePlate).toHaveBeenCalledWith(57, "A 123 BCD");
      expect(
        await screen.findByRole("heading", { level: 1, name: "A 123 BCD" })
      ).toBeInTheDocument();
      expect(screen.queryByText("Ya tenés un vehículo con esa patente.")).not.toBeInTheDocument();
    });
  });

  describe("back to the vehicle (FR-005, R9)", () => {
    it("should stay on the vehicle when saving after opening the window directly", async () => {
      mockedService.updatePlate.mockResolvedValue(apiOk({ id: 42, plate: "AC 456 DE" }));
      await renderPage(["/vehicles/42/edit"]);
      await typePlate("AC 456 DE");
      await expectClosed();
      expect(
        await screen.findByRole("heading", { level: 1, name: "AC 456 DE" })
      ).toBeInTheDocument();
    });

    it("should stay on the vehicle with Cancelar after opening the window directly", async () => {
      await renderPage(["/vehicles/42/edit"]);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await expectClosed();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      await expectFocusOnMoreActions();
    });

    it("should give the focus to Más acciones when saving after opening the window directly (CL9)", async () => {
      mockedService.updatePlate.mockResolvedValue(apiOk({ id: 42, plate: "AC 456 DE" }));
      await renderPage(["/vehicles/42/edit"]);
      await typePlate("AC 456 DE");
      await expectClosed();
      await expectFocusOnMoreActions();
    });
  });

  it("should go to Mis vehículos with vehicleDeletedElsewhere on vehicleNotFound", async () => {
    mockedService.updatePlate.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
    await renderPage();
    await typePlate("AC 456 DE");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
    ).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Este vehículo fue eliminado desde otro dispositivo."
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("should show the not found page for a vehicle that is not in the account", async () => {
    mockedService.searchRecords.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
    renderApp(["/vehicles/42/edit"]);
    expect(
      await screen.findByRole("heading", { level: 1, name: "No encontramos lo que buscás." })
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Patente")).not.toBeInTheDocument();
  });
});
