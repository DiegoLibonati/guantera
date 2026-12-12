import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";
import type { CurrentMileage, ServiceRecord } from "@/types/app";

import { formatDate } from "@/helpers/formatDate";
import { getToday } from "@/helpers/getToday";

import VehicleService from "@/services/vehicleService";

import { expectAlertMessage, expectFieldErrorIcon, expectNoIcon } from "@tests/__mocks__/icon.mock";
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

const SAVED: CurrentMileage = { km: 52300, date: "2026-12-08" };

const BackButton = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        void navigate(-1);
      }}
    >
      volver
    </button>
  );
};

const renderPage = async (
  initialEntries: string[] = ["/vehicles/42", "/vehicles/42/mileage"]
): Promise<RenderResult> => {
  const result = renderApp(initialEntries);
  await screen.findByRole("dialog", { name: "Actualizar kilometraje" });
  return result;
};

const renderStrict = async (
  initialEntries: string[] = ["/vehicles/42", "/vehicles/42/mileage"]
): Promise<RenderResult> => {
  const result = renderAppStrict(initialEntries, <BackButton />);
  await screen.findByRole("dialog", { name: "Actualizar kilometraje" });
  return result;
};

const getField = (): HTMLElement => screen.getByLabelText("Kilometraje actual");

const getDialog = (): HTMLElement => screen.getByRole("dialog", { name: "Actualizar kilometraje" });

const expectClosed = async (): Promise<void> => {
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
};

const typeKm = async (km: string): Promise<void> => {
  const user = userEvent.setup();
  await user.clear(getField());
  if (km !== "") await user.type(getField(), km);
};

const saveKm = async (km: string): Promise<void> => {
  await typeKm(km);
  await userEvent.setup().click(within(getDialog()).getByRole("button", { name: "Guardar" }));
};

const serveWith = (currentMileage: CurrentMileage | null): void => {
  serveVehicles([createMockVehicle({ currentMileage })]);
};

const records2024 = (): ServiceRecord[] =>
  Array.from({ length: 37 }, (_, index) => {
    const n = index + 1;
    const year = n <= 12 ? 2024 : 2015 + (n % 9);
    const month = String((n % 12) + 1).padStart(2, "0");
    return {
      id: n,
      date: `${year}-${month}-10`,
      km: n * 5000,
      workDone: `Service ${n}`,
      costCents: null,
    };
  });

describe("UpdateMileagePage", () => {
  beforeEach(() => {
    mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
    serveWith(null);
  });

  describe("the window (CA7, RN2)", () => {
    it("should be a window over the vehicle with the focus in an empty Kilometraje actual", async () => {
      await renderPage();
      const window = getDialog();
      expect(
        within(window).getByRole("heading", { level: 2, name: "Actualizar kilometraje" })
      ).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      const field = getField();
      expect(field).toHaveFocus();
      expect(field).toHaveValue("");
      expect(field).toHaveAttribute("id", "update-mileage-km");
      expect(field).toHaveAttribute("inputmode", "numeric");
      expect(field).toHaveAttribute("autocomplete", "off");
      expect(field).toHaveAccessibleDescription("Lo que marca hoy el tablero.");
      expect(within(field.parentElement!).getByText("km")).toHaveAttribute("aria-hidden", "true");
    });

    it("should not draw icons in the title, Guardar nor Cancelar (RN2 of v7)", async () => {
      await renderPage();
      const window = getDialog();
      expectNoIcon(
        within(window).getByRole("heading", { name: "Actualizar kilometraje" }),
        within(window).getByRole("button", { name: "Guardar" }),
        within(window).getByRole("button", { name: "Cancelar" })
      );
    });

    it("should come with the saved value grouped, 52.300 (CA3)", async () => {
      serveWith(SAVED);
      await renderPage();
      expect(getField()).toHaveValue("52.300");
    });

    it("should not close with a click on the backdrop (CL21 of v4)", async () => {
      await renderPage();
      fireEvent.click(getDialog());
      expect(getDialog()).toHaveAttribute("open");
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("saving (CA2, CA5, CA6)", () => {
    it("should save today, close, show Kilometraje actualizado. and the new value in the card", async () => {
      await renderPage();
      await saveKm("52300");
      expect(mockedService.updateMileage).toHaveBeenCalledWith(42, 52300, getToday());
      await expectClosed();
      expect(await screen.findByText("Kilometraje actualizado.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Actualizar kilometraje" })).toHaveFocus();
      expect(screen.getByText("52.300 km")).toHaveClass("mileage-card__value");
      expect(screen.getByText(`Actualizado el ${formatDate(getToday())}`)).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
    });

    it("should save 52.300 written with the dot as 52300", async () => {
      await renderPage();
      await saveKm("52.300");
      expect(mockedService.updateMileage).toHaveBeenCalledWith(42, 52300, getToday());
      await expectClosed();
    });

    it("should save a lower value with the same toast and no other message (CA5, CL1)", async () => {
      serveWith(SAVED);
      await renderPage();
      await saveKm("40000");
      expect(mockedService.updateMileage).toHaveBeenCalledWith(42, 40000, getToday());
      await expectClosed();
      expect(await screen.findByText("Kilometraje actualizado.")).toBeInTheDocument();
      expect(screen.getByText("40.000 km")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("should save the same value and move the date to today (CA6)", async () => {
      serveWith({ km: 52300, date: "2026-01-05" });
      await renderPage();
      expect(screen.getByText("Actualizado el 05/01/2026")).toBeInTheDocument();
      await saveKm("52.300");
      expect(mockedService.updateMileage).toHaveBeenCalledWith(42, 52300, getToday());
      await expectClosed();
      expect(
        await screen.findByText(`Actualizado el ${formatDate(getToday())}`)
      ).toBeInTheDocument();
      expect(screen.queryByText("Actualizado el 05/01/2026")).not.toBeInTheDocument();
    });
  });

  describe("field errors (CA4, CL5)", () => {
    it.each([
      ["empty", "", "Ingresá el kilometraje."],
      ["with a comma", "52,5", "El kilometraje tiene que ser un número entero, sin decimales."],
      ["over 2.000.000", "2.000.001", "El kilometraje no puede superar los 2.000.000 km."],
    ])(
      "should show the message %s in place of the hint, without calling the service",
      async (_case, km, message) => {
        const { container } = await renderPage();
        await saveKm(km);
        const field = getField();
        expect(field).toHaveAccessibleDescription(message);
        expect(field).toHaveAttribute("aria-invalid", "true");
        expectFieldErrorIcon(field);
        expect(field).toHaveFocus();
        expect(screen.queryByText("Lo que marca hoy el tablero.")).not.toBeInTheDocument();
        expect(mockedService.updateMileage).not.toHaveBeenCalled();
        expect(getDialog()).toBeInTheDocument();
        expect(await axe(container)).toHaveNoViolations();
      }
    );
  });

  describe("without connection (CL7, FR-009)", () => {
    it("should show saveError next to the buttons and keep the window and the number", async () => {
      mockedService.updateMileage.mockResolvedValue(apiNetworkError());
      const { container } = await renderPage();
      await saveKm("52300");
      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent("No se pudo guardar. Revisá tu conexión e intentá de nuevo.");
      expectAlertMessage(alert, "window__alert");
      expect(getDialog()).toBeInTheDocument();
      expect(getField()).toHaveValue("52300");
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should treat an unknown code like a network error", async () => {
      mockedService.updateMileage.mockResolvedValue(apiHttpError(400, { code: "invalidPayload" }));
      await renderPage();
      await saveKm("52300");
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
      );
      expect(getDialog()).toBeInTheDocument();
    });
  });

  it("should go to Mis vehículos with vehicleDeletedElsewhere on vehicleNotFound, with replace (RN7)", async () => {
    mockedService.updateMileage.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
    renderAppStrict(["/vehicles", "/vehicles/42", "/vehicles/42/mileage"], <BackButton />);
    await screen.findByRole("dialog", { name: "Actualizar kilometraje" });
    await saveKm("52300");
    expect(
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
    ).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Este vehículo fue eliminado desde otro dispositivo."
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByTestId("address")).toHaveTextContent("/vehicles");
    await userEvent.setup().click(screen.getByRole("button", { name: "volver" }));
    await waitFor(() => {
      expect(screen.getByTestId("address")).toHaveTextContent(/^\/vehicles\/42$/);
    });
  });

  it("should go to Iniciá sesión with sessionClosed", async () => {
    mockedService.updateMileage.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
    await renderPage();
    await saveKm("52300");
    expect(
      await screen.findByText("Tu sesión se cerró. Iniciá sesión de nuevo.")
    ).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  describe("while saving (CL2 of v7)", () => {
    const getClose = (): HTMLElement => within(getDialog()).getByRole("button", { name: "Cerrar" });
    const getCancel = (): HTMLElement =>
      within(getDialog()).getByRole("button", { name: "Cancelar" });

    it("should show Guardando… and not close with the X, Cancelar nor Escape, then close with the toast", async () => {
      const pending = deferred<ApiResult<CurrentMileage>>();
      mockedService.updateMileage.mockReturnValue(pending.promise);
      await renderStrict();
      await saveKm("52300");
      const user = userEvent.setup();
      const saving = screen.getByRole("button", { name: "Guardando…" });
      expect(saving).toHaveAttribute("aria-disabled", "true");
      expect(getClose()).toHaveAttribute("aria-disabled", "true");
      expect(getCancel()).toHaveAttribute("aria-disabled", "true");
      await user.click(saving);
      await user.click(getClose());
      await user.click(getCancel());
      fireEvent(getDialog(), new Event("cancel", { cancelable: true }));
      expect(getDialog()).toBeInTheDocument();
      expect(screen.getByTestId("address")).toHaveTextContent("/vehicles/42/mileage");
      expect(mockedService.updateMileage).toHaveBeenCalledTimes(1);
      await act(async () => {
        pending.resolve(apiOk({ km: 52300, date: getToday() }));
        await pending.promise;
      });
      await expectClosed();
      expect(await screen.findByText("Kilometraje actualizado.")).toBeInTheDocument();
    });
  });

  describe("closing without saving (CL16)", () => {
    const closeWith: [string, () => Promise<void>][] = [
      [
        "Cancelar",
        async (): Promise<void> => {
          await userEvent
            .setup()
            .click(within(getDialog()).getByRole("button", { name: "Cancelar" }));
        },
      ],
      [
        "the X",
        async (): Promise<void> => {
          await userEvent
            .setup()
            .click(within(getDialog()).getByRole("button", { name: "Cerrar" }));
        },
      ],
      [
        "Escape",
        async (): Promise<void> => {
          fireEvent(getDialog(), new Event("cancel", { cancelable: true }));
          await Promise.resolve();
        },
      ],
      [
        "Back",
        async (): Promise<void> => {
          await userEvent.setup().click(screen.getByRole("button", { name: "volver" }));
        },
      ],
    ];

    it.each(closeWith)(
      "should close with %s without saving nor asking, and give the focus back to Actualizar kilometraje",
      async (_case, close) => {
        serveWith(SAVED);
        await renderStrict();
        await typeKm("60000");
        await close();
        await expectClosed();
        expect(mockedService.updateMileage).not.toHaveBeenCalled();
        expect(screen.getByTestId("address")).toHaveTextContent(/^\/vehicles\/42$/);
        expect(screen.getByText("52.300 km")).toBeInTheDocument();
        await waitFor(() => {
          expect(screen.getByRole("button", { name: "Actualizar kilometraje" })).toHaveFocus();
        });
      }
    );
  });

  describe("from the address", () => {
    it("should show the not found page for a vehicle that does not exist (CL14)", async () => {
      renderAppStrict(["/vehicles/999999/mileage"]);
      expect(
        await screen.findByRole("heading", { level: 1, name: "No encontramos lo que buscás." })
      ).toBeInTheDocument();
      expect(screen.queryByLabelText("Kilometraje actual")).not.toBeInTheDocument();
    });

    it("should open over page 2 of 2024 with the field filled and keep ?page and ?year when closing (CL15, FR-003)", async () => {
      serveVehicles([createMockVehicle({ currentMileage: SAVED, records: records2024() })]);
      renderAppStrict(["/vehicles/42/mileage?page=2&year=2024"]);
      await screen.findByRole("dialog", { name: "Actualizar kilometraje" });
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
        page: 2,
        query: "",
        year: 2024,
      });
      expect(getField()).toHaveValue("52.300");
      expect(screen.getByTestId("address")).toHaveTextContent(
        "/vehicles/42/mileage?page=2&year=2024"
      );
      await userEvent.setup().click(within(getDialog()).getByRole("button", { name: "Cancelar" }));
      await expectClosed();
      expect(screen.getByTestId("address")).toHaveTextContent("/vehicles/42?page=2&year=2024");
      expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
    });
  });
});
