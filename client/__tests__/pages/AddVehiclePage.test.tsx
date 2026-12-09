import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useLocation, useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps, NavigateFunction } from "react-router";
import type { ApiResult } from "@/types/api";
import type { VehicleSummary } from "@/types/app";

import { GuanteraRouter } from "@/router/GuanteraRouter";

import VehicleService from "@/services/vehicleService";

import { expectAlertMessage, expectNoIcon } from "@tests/__mocks__/icon.mock";
import { renderWithProvider } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockFullVehicleList,
  createMockMe,
  deferred,
} from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const plateInvalid =
  "La patente no es válida. Ejemplos válidos: AB 123 CD, ABC 123, A 123 BCD, 123 ABC.";
const plateTaken = "Ya tenés un vehículo con esa patente.";
const limitReached = "Llegaste al máximo de 20 vehículos.";
const saveError = "No se pudo guardar. Revisá tu conexión e intentá de nuevo.";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

let probeNavigate: NavigateFunction | null = null;

const LocationProbe = (): JSX.Element => {
  const location = useLocation();
  probeNavigate = useNavigate();
  return (
    <p hidden data-testid="location">
      {location.pathname}
    </p>
  );
};

const renderAt = (entries: NonNullable<MemoryRouterProps["initialEntries"]>): RenderResult =>
  renderWithProvider(
    <>
      <GuanteraRouter />
      <LocationProbe />
    </>,
    entries
  );

const renderPage = async (
  vehicles: VehicleSummary[] = createMockMe().vehicles,
  initialEntries: NonNullable<MemoryRouterProps["initialEntries"]> = ["/vehicles", "/vehicles/new"]
): Promise<RenderResult> => {
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe(vehicles)));
  const result = renderAt(initialEntries);
  await screen.findByRole("dialog", { name: "Agregar vehículo" });
  return result;
};

const currentPath = (): string | null => screen.getByTestId("location").textContent;

const submit = async (plate: string): Promise<void> => {
  const user = userEvent.setup();
  if (plate !== "") await user.type(screen.getByLabelText("Patente"), plate);
  await user.click(screen.getByRole("button", { name: "Guardar" }));
};

const expectClosed = async (): Promise<void> => {
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
};

describe("AddVehiclePage", () => {
  describe("rendering", () => {
    it("should be a window over Mis vehículos with the focus in Patente (FR-005)", async () => {
      await renderPage();
      const window = screen.getByRole("dialog", { name: "Agregar vehículo" });
      expect(
        within(window).getByRole("heading", { level: 2, name: "Agregar vehículo" })
      ).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1, name: "Mis vehículos" })).toBeInTheDocument();
      const input = screen.getByLabelText("Patente");
      expect(input).toHaveFocus();
      expect(input).toHaveAttribute("autocapitalize", "characters");
      expect(input).toHaveAttribute("autocorrect", "off");
      expect(input).toHaveAttribute("spellcheck", "false");
      expect(input).toHaveAttribute("autocomplete", "off");
    });

    it("should show the hint of the plate (RN6)", async () => {
      await renderPage();
      expect(screen.getByLabelText("Patente")).toHaveAccessibleDescription("Ej.: AB 123 CD");
    });

    it("should have Guardar as primary and Cancelar as secondary", async () => {
      await renderPage();
      expect(screen.getByRole("button", { name: "Guardar" })).toHaveClass("action--primary");
      expect(screen.getByRole("button", { name: "Cancelar" })).toHaveClass("action--secondary");
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  it("should not draw icons in the title, Guardar nor Cancelar (RN2)", async () => {
    await renderPage();
    const dialog = screen.getByRole("dialog");
    expectNoIcon(
      within(dialog).getByRole("heading", { name: "Agregar vehículo" }),
      within(dialog).getByRole("button", { name: "Guardar" }),
      within(dialog).getByRole("button", { name: "Cancelar" })
    );
  });

  describe("saving", () => {
    it.each(["AB 12 CD", ""])("should reject %p without a request (escenario 5)", async (plate) => {
      const { container } = await renderPage();
      await submit(plate);
      const input = screen.getByLabelText("Patente");
      expect(screen.getByText(plateInvalid)).toBeInTheDocument();
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveFocus();
      expect(mockedService.addVehicle).not.toHaveBeenCalled();
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should add the plate, go to the vehicle with replace and show Vehículo agregado.", async () => {
      mockedService.addVehicle.mockResolvedValue(apiOk({ id: 7, plate: "AB 123 CD" }, 201));
      await renderPage();
      await submit("ab-123-cd");
      expect(mockedService.addVehicle).toHaveBeenCalledWith(
        expect.stringMatching(uuid),
        "AB 123 CD"
      );
      expect(
        await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/vehicles/7");
      expect(await screen.findByText("Vehículo agregado.")).toBeInTheDocument();
      await act(async () => {
        await probeNavigate?.(-1);
      });
      expect(currentPath()).toBe("/vehicles");
    });

    it("should show saveError, keep the plate and reuse the requestId (CL18 de v3, R4)", async () => {
      mockedService.addVehicle.mockResolvedValueOnce(apiNetworkError());
      mockedService.addVehicle.mockResolvedValueOnce(apiOk({ id: 7, plate: "AB 123 CD" }));
      await renderPage();
      await submit("AB 123 CD");
      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent(saveError);
      });
      expectAlertMessage(screen.getByRole("alert"), "window__alert");
      expect(screen.getByLabelText("Patente")).toHaveValue("AB 123 CD");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
      ).toBeInTheDocument();
      const [first, second] = mockedService.addVehicle.mock.calls;
      expect(first?.[0]).toMatch(uuid);
      expect(second?.[0]).toBe(first?.[0]);
    });

    it("should show plateTaken in the field (CA9 de v3)", async () => {
      mockedService.addVehicle.mockResolvedValue(apiHttpError(409, { code: "plateTaken" }));
      const { container } = await renderPage();
      await submit("AB 123 CD");
      const input = screen.getByLabelText("Patente");
      expect(await screen.findByText(plateTaken)).toBeInTheDocument();
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAccessibleDescription(plateTaken);
      expect(input).toHaveFocus();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should close the window and leave vehicleLimitReached in Mis vehículos", async () => {
      mockedService.addVehicle.mockResolvedValue(
        apiHttpError(409, { code: "vehicleLimitReached" })
      );
      await renderPage();
      await submit("AB 123 CD");
      await expectClosed();
      expect(currentPath()).toBe("/vehicles");
      expect(screen.getByRole("alert")).toHaveTextContent(limitReached);
    });

    it("should show Guardando… and send a single request with two taps (escenario 10)", async () => {
      const pending = deferred<ApiResult<{ id: number; plate: string }>>();
      mockedService.addVehicle.mockReturnValue(pending.promise);
      await renderPage();
      await submit("AB 123 CD");
      const user = userEvent.setup();
      const button = screen.getByRole("button", { name: "Guardando…" });
      expect(button).toHaveAttribute("aria-disabled", "true");
      await user.click(button);
      expect(mockedService.addVehicle).toHaveBeenCalledTimes(1);
      await act(async () => {
        pending.resolve(apiOk({ id: 7, plate: "AB 123 CD" }, 201));
        await pending.promise;
      });
    });

    it("should go to Iniciá sesión with sessionClosed", async () => {
      mockedService.addVehicle.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
      await renderPage();
      await submit("AB 123 CD");
      expect(
        await screen.findByText("Tu sesión se cerró. Iniciá sesión de nuevo.")
      ).toBeInTheDocument();
    });
  });

  describe("cancel", () => {
    it("should close without a request nor a confirmation (escenario 9)", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.type(screen.getByLabelText("Patente"), "AB 123 CD");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await expectClosed();
      expect(currentPath()).toBe("/vehicles");
      expect(mockedService.addVehicle).not.toHaveBeenCalled();
    });
  });

  describe("the X and Cancelar while saving (CL2, CA11, R7)", () => {
    const getClose = (): HTMLElement =>
      within(screen.getByRole("dialog")).getByRole("button", { name: "Cerrar" });
    const getCancel = (): HTMLElement =>
      within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" });

    const tryToClose = async (): Promise<void> => {
      const user = userEvent.setup();
      await user.click(getClose());
      await user.click(getCancel());
      fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
    };

    it("should close with the X like Cancelar and give the focus back to Agregar vehículo", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(getClose());
      await expectClosed();
      expect(currentPath()).toBe("/vehicles");
      expect(screen.getByRole("button", { name: "Agregar vehículo" })).toHaveFocus();
    });

    it("should not close while saving, and open the vehicle with its toast after saving", async () => {
      const pending = deferred<ApiResult<{ id: number; plate: string }>>();
      mockedService.addVehicle.mockReturnValue(pending.promise);
      await renderPage();
      await submit("AB 123 CD");
      expect(getClose()).toHaveAttribute("aria-disabled", "true");
      expect(getCancel()).toHaveAttribute("aria-disabled", "true");

      await tryToClose();

      expect(screen.getByRole("dialog", { name: "Agregar vehículo" })).toBeInTheDocument();
      expect(currentPath()).toBe("/vehicles/new");
      await act(async () => {
        pending.resolve(apiOk({ id: 7, plate: "AB 123 CD" }, 201));
        await pending.promise;
      });
      expect(await screen.findByText("Vehículo agregado.")).toBeInTheDocument();
      expect(currentPath()).toBe("/vehicles/7");
    });

    it("should stay open with saveError after a failed save, and close again with the X", async () => {
      const pending = deferred<ApiResult<{ id: number; plate: string }>>();
      mockedService.addVehicle.mockReturnValue(pending.promise);
      await renderPage();
      await submit("AB 123 CD");
      await tryToClose();

      await act(async () => {
        pending.resolve(apiNetworkError());
        await pending.promise;
      });

      expect(await screen.findByRole("alert")).toHaveTextContent(saveError);
      expect(getClose()).not.toHaveAttribute("aria-disabled");
      expect(getCancel()).not.toHaveAttribute("aria-disabled");
      const user = userEvent.setup();
      await user.click(getClose());
      await expectClosed();
      expect(currentPath()).toBe("/vehicles");
    });
  });

  describe("with 20 vehicles", () => {
    it("should close and leave vehicleLimitReached in Mis vehículos when entering directly", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(createMockFullVehicleList())));
      renderAt(["/vehicles/new"]);
      expect(await screen.findByRole("alert")).toHaveTextContent(limitReached);
      expect(screen.getByRole("heading", { level: 1, name: "Mis vehículos" })).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.queryByLabelText("Patente")).not.toBeInTheDocument();
      expect(currentPath()).toBe("/vehicles");
    });

    it("should take the window as full with vehicleCount 20 and only the 12 of page 1 (Assumptions)", async () => {
      const me = createMockMe(createMockFullVehicleList());
      expect(me.vehicles).toHaveLength(12);
      mockedService.getMe.mockResolvedValue(apiOk(me));
      renderAt(["/vehicles", "/vehicles/new"]);
      expect(await screen.findByRole("alert")).toHaveTextContent(limitReached);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(mockedService.addVehicle).not.toHaveBeenCalled();
    });
  });
});
