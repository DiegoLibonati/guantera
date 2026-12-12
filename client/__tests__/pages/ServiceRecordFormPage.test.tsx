import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import type { ApiResult } from "@/types/api";
import type { ServiceRecord, ServiceRecordData, Vehicle, VehicleRecordsPage } from "@/types/app";

import VehicleService from "@/services/vehicleService";

import { COARSE_POINTER_QUERY } from "@/constants/vars";

import { expectAlertMessage, expectFieldErrorIcon, expectNoIcon } from "@tests/__mocks__/icon.mock";
import { setMediaQuery } from "@tests/__mocks__/matchMedia.mock";
import { renderApp, renderAppStrict } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockEmptyVehicle,
  createMockMe,
  createMockRecords37,
  createMockRecordsPage,
  createMockVehicle,
  deferred,
} from "@tests/__mocks__/vehicle.mock";
import { serveVehicles } from "@tests/__mocks__/vehicleServer.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const saveError = "No se pudo guardar. Revisá tu conexión e intentá de nuevo.";

const renderPage = async (
  initialEntries: string[] = ["/vehicles/42", "/vehicles/42/services/new"],
  title = "Agregar service"
): Promise<RenderResult> => {
  const result = renderApp(initialEntries);
  await screen.findByRole("dialog", { name: title });
  return result;
};

const setupUser = (): UserEvent => userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

interface FormValues {
  date?: string;
  km?: string;
  workDone?: string;
  cost?: string;
}

const fillForm = async (user: UserEvent, values: FormValues): Promise<void> => {
  if (values.date !== undefined) {
    const date = screen.getByLabelText("Fecha");
    await user.clear(date);
    if (values.date !== "") await user.type(date, values.date);
  }
  if (values.km) await user.type(screen.getByLabelText("Kilometraje"), values.km);
  if (values.workDone) await user.type(screen.getByLabelText("Qué se hizo"), values.workDone);
  if (values.cost) await user.type(screen.getByLabelText("Costo (opcional)"), values.cost);
};

const save = async (user: UserEvent): Promise<void> => {
  await user.click(screen.getByRole("button", { name: "Guardar" }));
};

const expectClosed = async (): Promise<void> => {
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
};

const validValues: FormValues = {
  date: "15/03/2026",
  km: "45000",
  workDone: "Cambio de aceite y filtro de aceite",
  cost: "85000",
};

const validData: ServiceRecordData = {
  date: "2026-03-15",
  km: 45000,
  workDone: "Cambio de aceite y filtro de aceite",
  costCents: 8500000,
};

const findList = (): Promise<HTMLElement> => screen.findByRole("list");

const mockVehicle = (vehicle: Vehicle): void => {
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
  serveVehicles([vehicle]);
};

describe("ServiceRecordFormPage", () => {
  beforeEach(() => {
    jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0), advanceTimers: true });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("new record", () => {
    it("should not draw icons in the title, Guardar nor Cancelar (RN2)", async () => {
      await renderPage();
      const dialog = screen.getByRole("dialog");
      expectNoIcon(
        within(dialog).getByRole("heading", { name: "Agregar service" }),
        within(dialog).getByRole("button", { name: "Guardar" }),
        within(dialog).getByRole("button", { name: "Cancelar" })
      );
    });

    beforeEach(() => {
      mockVehicle(createMockEmptyVehicle());
    });

    describe("rendering", () => {
      it("should be a window over the vehicle, with the focus in Fecha (FR-005)", async () => {
        await renderPage();
        const window = screen.getByRole("dialog", { name: "Agregar service" });
        expect(
          within(window).getByRole("heading", { level: 2, name: "Agregar service" })
        ).toBeInTheDocument();
        expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
        expect(screen.getByLabelText("Fecha")).toHaveFocus();
      });

      it("should start with the date of today (FR-009)", async () => {
        await renderPage();
        const date = screen.getByLabelText("Fecha");
        expect(date).toHaveValue("28/11/2026");
        expect(date).toHaveAccessibleDescription("DD/MM/AAAA");
      });

      it("should show km inside Kilometraje and $ inside Costo (RN6)", async () => {
        await renderPage();
        const km = screen.getByLabelText("Kilometraje");
        const cost = screen.getByLabelText("Costo (opcional)");
        expect(km).toHaveAttribute("inputmode", "numeric");
        expect(cost).toHaveAttribute("inputmode", "decimal");
        expect(within(km.parentElement!).getByText("km")).toHaveAttribute("aria-hidden", "true");
        expect(within(cost.parentElement!).getByText("$")).toHaveAttribute("aria-hidden", "true");
        expect(screen.getByLabelText("Qué se hizo")).toHaveValue("");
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

    describe("saving", () => {
      it("should save with addRecord, close the window and show Service guardado.", async () => {
        await renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        await expectClosed();
        const list = await findList();
        expect(mockedService.addRecord).toHaveBeenCalledWith(42, expect.any(String), validData);
        expect(within(list).getByText("15/03/2026")).toBeInTheDocument();
        expect(within(list).getByText("45.000 km")).toBeInTheDocument();
        expect(within(list).getByText("$ 85.000,00")).toBeInTheDocument();
        expect(await screen.findByText("Service guardado.")).toBeInTheDocument();
      });

      it("should save the date of today when it is not changed", async () => {
        await renderPage();
        const user = setupUser();
        await fillForm(user, { km: "45000", workDone: "Cambio de aceite" });
        await save(user);
        await expectClosed();
        expect(mockedService.addRecord).toHaveBeenCalledWith(42, expect.any(String), {
          date: "2026-11-28",
          km: 45000,
          workDone: "Cambio de aceite",
          costCents: null,
        });
      });

      it("should send costCents null with an empty cost and show the dash", async () => {
        await renderPage();
        const user = setupUser();
        await fillForm(user, { ...validValues, cost: "" });
        await save(user);
        expect(within(await findList()).getByText("—")).toBeInTheDocument();
        expect(mockedService.addRecord).toHaveBeenCalledWith(42, expect.any(String), {
          ...validData,
          costCents: null,
        });
      });

      it("should use another requestId in another window", async () => {
        await renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        await expectClosed();
        await user.click(await screen.findByRole("button", { name: "Agregar service" }));
        await screen.findByRole("dialog", { name: "Agregar service" });
        await fillForm(user, validValues);
        await save(user);
        await expectClosed();
        const [first, second] = mockedService.addRecord.mock.calls;
        expect(first?.[1]).not.toBe(second?.[1]);
        expect(within(screen.getByRole("list")).getAllByText("45.000 km")).toHaveLength(2);
      });

      it("should use the same requestId when retrying after a network failure", async () => {
        mockedService.addRecord.mockResolvedValueOnce(apiNetworkError());
        await renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        await waitFor(() => {
          expect(screen.getByRole("alert")).toHaveTextContent(saveError);
        });
        await save(user);
        await expectClosed();
        const [first, second] = mockedService.addRecord.mock.calls;
        expect(first?.[1]).toBe(second?.[1]);
      });

      it("should save once with two quick taps, saying Guardando… (CL11)", async () => {
        const pending = deferred<ApiResult<ServiceRecord>>();
        mockedService.addRecord.mockReturnValue(pending.promise);
        const { container } = await renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        const button = screen.getByRole("button", { name: "Guardando…" });
        expect(button).toHaveAttribute("aria-disabled", "true");
        await user.click(button);
        expect(mockedService.addRecord).toHaveBeenCalledTimes(1);
        expect(await axe(container)).toHaveNoViolations();
        await act(async () => {
          pending.resolve(apiOk({ id: 1, ...validData }, 201));
          await pending.promise;
        });
      });
    });

    describe("errors", () => {
      it("should reject a future date written with a mouse", async () => {
        await renderPage();
        const user = setupUser();
        await fillForm(user, { ...validValues, date: "29/11/2026" });
        await save(user);
        expect(screen.getByText("La fecha no puede ser posterior a hoy.")).toBeInTheDocument();
        expect(mockedService.addRecord).not.toHaveBeenCalled();
      });

      it("should reject a km with decimals and focus it", async () => {
        await renderPage();
        const user = setupUser();
        await fillForm(user, { ...validValues, km: "45,5" });
        await save(user);
        expect(
          screen.getByText("El kilometraje tiene que ser un número entero, sin decimales.")
        ).toBeInTheDocument();
        expect(screen.getByLabelText("Kilometraje")).toHaveFocus();
        expect(mockedService.addRecord).not.toHaveBeenCalled();
      });

      it("should show the three required messages at once and focus Fecha", async () => {
        await renderPage();
        const user = setupUser();
        await fillForm(user, { date: "" });
        await save(user);
        expect(screen.getByText("Ingresá la fecha del service.")).toBeInTheDocument();
        expect(screen.getByText("Ingresá el kilometraje.")).toBeInTheDocument();
        expect(screen.getByText("Ingresá qué se hizo.")).toBeInTheDocument();
        expectFieldErrorIcon(screen.getByLabelText("Kilometraje"));
        expect(screen.getByLabelText("Fecha")).toHaveFocus();
        expect(mockedService.addRecord).not.toHaveBeenCalled();
      });

      it("should replace the hint of Qué se hizo with its error (CA18)", async () => {
        await renderPage();
        expect(screen.getByLabelText("Qué se hizo")).toHaveAccessibleDescription(
          "Hasta 500 caracteres."
        );
        const user = setupUser();
        await save(user);
        expect(screen.getByLabelText("Qué se hizo")).toHaveAccessibleDescription(
          "Ingresá qué se hizo."
        );
        expect(screen.queryByText("Hasta 500 caracteres.")).not.toBeInTheDocument();
      });

      it("should reject emojis in work done", async () => {
        await renderPage();
        const user = setupUser();
        await fillForm(user, { date: "15/03/2026", km: "45000" });
        await user.click(screen.getByLabelText("Qué se hizo"));
        await user.paste("Cambio de aceite 🚗");
        await save(user);
        expect(
          screen.getByText(
            "Sacá los emojis o símbolos especiales: no se pueden poner en la libreta."
          )
        ).toBeInTheDocument();
        expect(mockedService.addRecord).not.toHaveBeenCalled();
      });

      it("should show saveError next to Guardar and keep the four fields without connection", async () => {
        mockedService.addRecord.mockResolvedValue(apiNetworkError());
        await renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        await waitFor(() => {
          expect(screen.getByRole("alert")).toHaveTextContent(saveError);
        });
        expect(screen.getByRole("dialog")).toContainElement(screen.getByRole("alert"));
        expectAlertMessage(screen.getByRole("alert"), "window__alert");
        expect(screen.getByLabelText("Fecha")).toHaveValue("15/03/2026");
        expect(screen.getByLabelText("Kilometraje")).toHaveValue("45000");
        expect(screen.getByLabelText("Qué se hizo")).toHaveValue(
          "Cambio de aceite y filtro de aceite"
        );
        expect(screen.getByLabelText("Costo (opcional)")).toHaveValue("85000");
      });

      it("should not show anything in the window with sessionClosed", async () => {
        mockedService.addRecord.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
        await renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        await act(async () => {
          await Promise.resolve();
        });
        expect(screen.queryByText(saveError)).not.toBeInTheDocument();
      });

      it("should have no accessibility violations with errors", async () => {
        const { container } = await renderPage();
        const user = setupUser();
        await fillForm(user, { date: "" });
        await save(user);
        expect(await axe(container)).toHaveNoViolations();
      });
    });

    describe("with a mouse (escenario 13 de US6)", () => {
      it("should save the date typed over the date of today, without a date input", async () => {
        setMediaQuery(COARSE_POINTER_QUERY, false);
        await renderPage();
        expect(document.querySelector('input[type="date"]')).toBeNull();
        const user = setupUser();
        const date = screen.getByLabelText("Fecha");
        await user.clear(date);
        await user.type(date, "15/03/2026");
        await fillForm(user, { km: "45000", workDone: "Cambio de aceite y filtro de aceite" });
        await save(user);
        await expectClosed();
        expect(mockedService.addRecord).toHaveBeenCalledWith(42, expect.any(String), {
          ...validData,
          costCents: null,
        });
      });
    });

    describe("touching the screen (RN6, CL19)", () => {
      beforeEach(() => {
        setMediaQuery(COARSE_POINTER_QUERY, true);
      });

      it("should use the calendar of the device with the date of today", async () => {
        await renderPage();
        const date = screen.getByLabelText("Fecha");
        expect(date).toHaveAttribute("type", "date");
        expect(date).toHaveValue("2026-11-28");
        expect(screen.getByText("28/11/2026")).toBeInTheDocument();
      });

      it("should not save tomorrow chosen in the calendar", async () => {
        await renderPage();
        const user = setupUser();
        fireEvent.change(screen.getByLabelText("Fecha"), { target: { value: "2026-11-29" } });
        await fillForm(user, { km: "45000", workDone: "Cambio de aceite" });
        await save(user);
        expect(screen.getByText("La fecha no puede ser posterior a hoy.")).toBeInTheDocument();
        expect(mockedService.addRecord).not.toHaveBeenCalled();
      });

      it("should not save a date of 1899 chosen in the calendar", async () => {
        await renderPage();
        const user = setupUser();
        fireEvent.change(screen.getByLabelText("Fecha"), { target: { value: "1899-12-31" } });
        await fillForm(user, { km: "45000", workDone: "Cambio de aceite" });
        await save(user);
        expect(
          screen.getByText("La fecha no es válida. Usá el formato DD/MM/AAAA.")
        ).toBeInTheDocument();
        expect(mockedService.addRecord).not.toHaveBeenCalled();
      });

      it("should save the date chosen in the calendar", async () => {
        await renderPage();
        const user = setupUser();
        fireEvent.change(screen.getByLabelText("Fecha"), { target: { value: "2026-03-15" } });
        await fillForm(user, { km: "45000", workDone: "Cambio de aceite y filtro de aceite" });
        await save(user);
        await expectClosed();
        expect(mockedService.addRecord).toHaveBeenCalledWith(42, expect.any(String), {
          ...validData,
          costCents: null,
        });
      });

      it("should have no accessibility violations", async () => {
        const { container } = await renderPage();
        expect(await axe(container)).toHaveNoViolations();
      });
    });

    describe("closing", () => {
      it("should go back to the vehicle without saving with Cancelar", async () => {
        await renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        await expectClosed();
        expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
        expect(mockedService.addRecord).not.toHaveBeenCalled();
      });

      it("should go to the vehicle when saving after opening the window directly", async () => {
        await renderPage(["/vehicles/42/services/new"]);
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        await expectClosed();
        expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
        expect(screen.queryByRole("heading", { level: 1, name: "Mis vehículos" })).toBeNull();
      });

      it("should go to the vehicle with Cancelar after opening the window directly", async () => {
        await renderPage(["/vehicles/42/services/new"]);
        const user = setupUser();
        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        await expectClosed();
        expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
        expect(mockedService.addRecord).not.toHaveBeenCalled();
      });
    });
  });

  describe("edit record", () => {
    beforeEach(() => {
      mockVehicle(createMockVehicle());
    });

    const editEntries = (id: string): string[] => [
      "/vehicles/42",
      `/vehicles/42/services/${id}/edit`,
    ];

    const renderEdit = (id: string): Promise<RenderResult> =>
      renderPage(editEntries(id), "Editar service");

    it("should show the stored values with the focus in Fecha, without asking for the service", async () => {
      await renderEdit("3");
      expect(mockedService.getRecord).not.toHaveBeenCalled();
      expect(screen.getByLabelText("Fecha")).toHaveFocus();
      expect(screen.getByLabelText("Fecha")).toHaveValue("15/03/2026");
      expect(screen.getByLabelText("Kilometraje")).toHaveValue("45.000");
      expect(screen.getByLabelText("Qué se hizo")).toHaveValue("Rotación de cubiertas");
      expect(screen.getByLabelText("Costo (opcional)")).toHaveValue("$ 0,00");
    });

    it("should leave the cost empty for record 2", async () => {
      await renderEdit("2");
      expect(screen.getByLabelText("Costo (opcional)")).toHaveValue("");
      expect(screen.getByLabelText("Qué se hizo")).toHaveValue(
        "Service de los 30.000\nCambio de correa"
      );
    });

    it("should save the change with updateRecord keeping the id, with Service actualizado.", async () => {
      await renderEdit("3");
      const user = setupUser();
      const km = screen.getByLabelText("Kilometraje");
      await user.clear(km);
      await user.type(km, "46000");
      await save(user);
      await expectClosed();
      expect(within(await findList()).getByText("46.000 km")).toBeInTheDocument();
      expect(mockedService.updateRecord).toHaveBeenCalledWith(42, 3, {
        date: "2026-03-15",
        km: 46000,
        workDone: "Rotación de cubiertas",
        costCents: 0,
      });
      expect(await screen.findByText("Service actualizado.")).toBeInTheDocument();
    });

    it("should move the record when its date changes", async () => {
      await renderEdit("3");
      const user = setupUser();
      await fillForm(user, { date: "01/01/2020" });
      await save(user);
      await expectClosed();
      const items = within(await findList()).getAllByRole("listitem");
      expect(items.at(-1)).toHaveTextContent("01/01/2020");
      expect(items.at(-1)).toHaveTextContent("Rotación de cubiertas");
    });

    it("should not change anything with Cancelar", async () => {
      await renderEdit("3");
      const user = setupUser();
      await user.clear(screen.getByLabelText("Kilometraje"));
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await expectClosed();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(mockedService.updateRecord).not.toHaveBeenCalled();
    });

    it("should show saveError and keep the edited values without connection", async () => {
      mockedService.updateRecord.mockResolvedValue(apiNetworkError());
      await renderEdit("3");
      const user = setupUser();
      const km = screen.getByLabelText("Kilometraje");
      await user.clear(km);
      await user.type(km, "46000");
      await save(user);
      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent(saveError);
      });
      expect(km).toHaveValue("46000");
    });

    it.each(["999999", "abc", "0"])(
      "should show the not found state inside the window for service %s",
      async (id) => {
        const { container } = await renderEdit(id);
        const window = screen.getByRole("dialog", { name: "Editar service" });
        expect(
          within(window).getByRole("heading", { level: 2, name: "No encontramos lo que buscás." })
        ).toBeInTheDocument();
        expect(window.querySelector("svg.lucide-file-question-mark")).toHaveClass("icon--state");
        expect(within(window).getByText("Puede que se haya eliminado.")).toBeInTheDocument();
        const link = within(window).getByRole("link", { name: "Ir a Mis vehículos" });
        expect(link).toHaveAttribute("href", "/vehicles");
        expect(link).toHaveClass("action", "action--primary");
        expect(within(window).queryByLabelText("Fecha")).not.toBeInTheDocument();
        expect(await axe(container)).toHaveNoViolations();
      }
    );

    it("should ask for a service that is not on the page and show not found on serviceNotFound", async () => {
      await renderEdit("999999");
      expect(mockedService.getRecord).toHaveBeenCalledWith(42, 999999);
    });

    it.each(["abc", "0"])("should not ask for the service %s", async (id) => {
      await renderEdit(id);
      expect(mockedService.getRecord).not.toHaveBeenCalled();
    });

    it.each(["Guardar", "Cancelar"])(
      "should go to the vehicle with %s after opening the window directly",
      async (button) => {
        await renderPage(["/vehicles/42/services/3/edit"], "Editar service");
        const user = setupUser();
        await user.click(screen.getByRole("button", { name: button }));
        await expectClosed();
        expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      }
    );

    it("should have no accessibility violations", async () => {
      const { container } = await renderEdit("2");
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("the X and Cancelar while saving (CL2, CA11, R7)", () => {
    beforeEach(() => {
      mockVehicle(createMockVehicle());
    });

    const getClose = (): HTMLElement =>
      within(screen.getByRole("dialog")).getByRole("button", { name: "Cerrar" });
    const getCancel = (): HTMLElement =>
      within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" });

    const tryToClose = async (user: UserEvent, address: string, title: string): Promise<void> => {
      expect(getClose()).toHaveAttribute("aria-disabled", "true");
      expect(getCancel()).toHaveAttribute("aria-disabled", "true");
      await user.click(getClose());
      await user.click(getCancel());
      fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
      expect(screen.getByRole("dialog", { name: title })).toBeInTheDocument();
      expect(screen.getByTestId("address")).toHaveTextContent(address);
    };

    it("should close Agregar service with the X and give the focus back to Agregar service", async () => {
      await renderPage();
      const user = setupUser();
      await user.click(getClose());
      await expectClosed();
      expect(screen.getByRole("button", { name: "Agregar service" })).toHaveFocus();
    });

    it("should close Editar service with the X and give the focus back to its pencil", async () => {
      await renderPage(["/vehicles/42", "/vehicles/42/services/3/edit"], "Editar service");
      const user = setupUser();
      await user.click(getClose());
      await expectClosed();
      expect(
        screen.getByRole("button", { name: "Editar service del 15/03/2026 a 45.000 km" })
      ).toHaveFocus();
    });

    it("should not close Agregar service while saving, and close with Service guardado. after saving", async () => {
      const pending = deferred<ApiResult<ServiceRecord>>();
      mockedService.addRecord.mockReturnValue(pending.promise);
      const address = "/vehicles/42/services/new";
      renderAppStrict(["/vehicles/42", address]);
      await screen.findByRole("dialog", { name: "Agregar service" });
      const user = setupUser();
      await fillForm(user, validValues);
      await save(user);

      await tryToClose(user, address, "Agregar service");

      await act(async () => {
        pending.resolve(apiOk({ id: 1, ...validData }, 201));
        await pending.promise;
      });
      await expectClosed();
      expect(await screen.findByText("Service guardado.")).toBeInTheDocument();
    });

    it("should not close Editar service while saving, and work again after a failed save", async () => {
      const pending = deferred<ApiResult<ServiceRecord>>();
      mockedService.updateRecord.mockReturnValue(pending.promise);
      const address = "/vehicles/42/services/3/edit";
      renderAppStrict(["/vehicles/42", address]);
      await screen.findByRole("dialog", { name: "Editar service" });
      const user = setupUser();
      await save(user);

      await tryToClose(user, address, "Editar service");

      await act(async () => {
        pending.resolve(apiNetworkError());
        await pending.promise;
      });
      expect(await screen.findByRole("alert")).toHaveTextContent(saveError);
      expect(getClose()).not.toHaveAttribute("aria-disabled");
      expect(getCancel()).not.toHaveAttribute("aria-disabled");
      await user.click(getClose());
      await expectClosed();
    });

    it("should close the state No encontramos lo que buscás. with the X", async () => {
      await renderPage(["/vehicles/42", "/vehicles/42/services/999999/edit"], "Editar service");
      const user = setupUser();
      expect(getClose()).not.toHaveAttribute("aria-disabled");
      await user.click(getClose());
      await expectClosed();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
    });
  });

  describe("a service outside the page (CL13, research R11)", () => {
    const vehicle37 = (): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      currentMileage: null,
      records: createMockRecords37(),
    });

    const entries = ["/vehicles", "/vehicles/42", "/vehicles/42/services/5/edit"];

    const expectRecordValues = (): void => {
      expect(screen.getByLabelText("Fecha")).toHaveValue("10/01/2016");
      expect(screen.getByLabelText("Kilometraje")).toHaveValue("25.000");
      expect(screen.getByLabelText("Qué se hizo")).toHaveValue("Service 5");
      expect(screen.getByLabelText("Costo (opcional)")).toHaveValue("");
      expect(screen.getByLabelText("Fecha")).toHaveFocus();
    };

    beforeEach(() => {
      mockVehicle(vehicle37());
    });

    it("should not open the window while the service arrives, and then open it with its values and the focus in Fecha", async () => {
      const pending = deferred<ApiResult<ServiceRecord>>();
      mockedService.getRecord.mockReturnValueOnce(pending.promise);
      const { container } = renderApp(entries);
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      await waitFor(() => {
        expect(mockedService.getRecord).toHaveBeenCalledWith(42, 5);
      });
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
      await act(async () => {
        pending.resolve(apiOk(createMockRecords37()[4]!));
        await pending.promise;
      });
      expect(await screen.findByRole("dialog", { name: "Editar service" })).toBeInTheDocument();
      expectRecordValues();
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should save the service that was asked for with updateRecord", async () => {
      await renderPage(entries, "Editar service");
      const user = setupUser();
      const km = screen.getByLabelText("Kilometraje");
      await user.clear(km);
      await user.type(km, "26000");
      await save(user);
      await expectClosed();
      expect(mockedService.updateRecord).toHaveBeenCalledWith(42, 5, {
        date: "2016-01-10",
        km: 26000,
        workDone: "Service 5",
        costCents: null,
      });
      expect(await screen.findByText("Service actualizado.")).toBeInTheDocument();
    });

    it("should go to Mis vehículos with vehicleDeletedElsewhere on vehicleNotFound", async () => {
      mockedService.getRecord.mockResolvedValueOnce(apiHttpError(404, { code: "vehicleNotFound" }));
      renderApp(entries);
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Este vehículo fue eliminado desde otro dispositivo."
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });

    it("should close the state No se pudo cargar. with the X (CA13)", async () => {
      mockedService.getRecord.mockResolvedValueOnce(apiNetworkError());
      await renderPage(entries, "Editar service");
      const close = within(screen.getByRole("dialog")).getByRole("button", { name: "Cerrar" });
      expect(close).not.toHaveAttribute("aria-disabled");
      const user = setupUser();
      await user.click(close);
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    });

    it("should show No se pudo cargar. with Reintentar without connection, and the values after retrying", async () => {
      mockedService.getRecord.mockResolvedValueOnce(apiNetworkError());
      const { container } = await renderPage(entries, "Editar service");
      const window = screen.getByRole("dialog", { name: "Editar service" });
      expect(
        within(window).getByRole("heading", { level: 2, name: "No se pudo cargar." })
      ).toBeInTheDocument();
      expect(within(window).getByText("Revisá tu conexión.")).toBeInTheDocument();
      const retry = within(window).getByRole("button", { name: "Reintentar" });
      expect(retry).toHaveAttribute("id", "record-retry");
      expect(retry).toHaveClass("action--secondary");
      expect(retry).toHaveFocus();
      expect(within(window).queryByLabelText("Fecha")).not.toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
      const pending = deferred<ApiResult<ServiceRecord>>();
      mockedService.getRecord.mockReturnValueOnce(pending.promise);
      const user = setupUser();
      await user.click(retry);
      const waiting = within(window).getByRole("button", { name: "Cargando…" });
      expect(waiting).toHaveAttribute("id", "record-retry");
      expect(waiting).toHaveAttribute("aria-disabled", "true");
      await user.click(waiting);
      expect(mockedService.getRecord).toHaveBeenCalledTimes(2);
      expect(await axe(container)).toHaveNoViolations();
      await act(async () => {
        pending.resolve(apiOk(createMockRecords37()[4]!));
        await pending.promise;
      });
      expect(await screen.findByLabelText("Fecha")).toBeInTheDocument();
      expectRecordValues();
    });

    it("should show Reintentar again when retrying fails", async () => {
      mockedService.getRecord.mockResolvedValue(apiNetworkError());
      await renderPage(entries, "Editar service");
      const user = setupUser();
      await user.click(screen.getByRole("button", { name: "Reintentar" }));
      expect(await screen.findByRole("button", { name: "Reintentar" })).not.toHaveAttribute(
        "aria-disabled"
      );
      expect(mockedService.getRecord).toHaveBeenCalledTimes(2);
    });
  });

  describe("waiting for the page after saving (US4, escenario 9, CL17)", () => {
    beforeEach(() => {
      mockVehicle(createMockVehicle());
    });

    const holdNextPage = (): (() => Promise<void>) => {
      const serve = mockedService.searchRecords.getMockImplementation();
      const gate = deferred<undefined>();
      mockedService.searchRecords.mockImplementationOnce(async (vehicleId, view) => {
        await gate.promise;
        return serve!(vehicleId, view);
      });
      return async (): Promise<void> => {
        await act(async () => {
          gate.resolve(undefined);
          await gate.promise;
        });
      };
    };

    it.each([
      [
        "new",
        ["/vehicles/42", "/vehicles/42/services/new"],
        "Agregar service",
        "Service guardado.",
      ],
      [
        "edit",
        ["/vehicles/42", "/vehicles/42/services/3/edit"],
        "Editar service",
        "Service actualizado.",
      ],
    ])(
      "should keep Guardando… and the window without a notice until the page arrives in %s mode",
      async (mode, entries, title, toast) => {
        const { container } = await renderPage(entries, title);
        const user = setupUser();
        if (mode === "new") await fillForm(user, validValues);
        const release = holdNextPage();
        await save(user);
        await waitFor(() => {
          expect(mockedService.searchRecords).toHaveBeenCalledTimes(2);
        });
        expect(screen.getByRole("button", { name: "Guardando…" })).toHaveAttribute(
          "aria-disabled",
          "true"
        );
        expect(screen.getByRole("dialog", { name: title })).toBeInTheDocument();
        expect(screen.queryByText(toast)).not.toBeInTheDocument();
        expect(await axe(container)).toHaveNoViolations();
        await release();
        await expectClosed();
        expect(await screen.findByText(toast)).toBeInTheDocument();
      }
    );

    it.each([
      [
        "new",
        ["/vehicles/42", "/vehicles/42/services/new"],
        "Agregar service",
        "Service guardado.",
      ],
      [
        "edit",
        ["/vehicles/42", "/vehicles/42/services/3/edit"],
        "Editar service",
        "Service actualizado.",
      ],
    ])(
      "should show saveError with what was typed and no notice when the page does not arrive in %s mode",
      async (mode, entries, title, toast) => {
        await renderPage(entries, title);
        const user = setupUser();
        if (mode === "new") await fillForm(user, validValues);
        const km = screen.getByLabelText("Kilometraje");
        if (mode === "edit") {
          await user.clear(km);
          await user.type(km, "46000");
        }
        mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
        await save(user);
        await waitFor(() => {
          expect(screen.getByRole("alert")).toHaveTextContent(saveError);
        });
        expect(screen.getByRole("dialog", { name: title })).toBeInTheDocument();
        expect(km).toHaveValue(mode === "new" ? "45000" : "46000");
        expect(screen.queryByText(toast)).not.toBeInTheDocument();
      }
    );

    it("should save once more with the same requestId after the page did not arrive", async () => {
      await renderPage();
      const user = setupUser();
      await fillForm(user, validValues);
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      await save(user);
      await waitFor(() => {
        expect(screen.getByRole("alert")).toHaveTextContent(saveError);
      });
      const page = deferred<ApiResult<VehicleRecordsPage>>();
      mockedService.searchRecords.mockReturnValueOnce(page.promise);
      await save(user);
      const [first, second] = mockedService.addRecord.mock.calls;
      expect(first?.[1]).toBe(second?.[1]);
      await act(async () => {
        page.resolve(apiOk(createMockRecordsPage()));
        await page.promise;
      });
      await expectClosed();
    });
  });

  describe("changes from another device (CL24)", () => {
    it("should close the window with serviceDeletedElsewhere and without that service", async () => {
      mockVehicle(createMockVehicle());
      const remove = mockedService.deleteRecord.getMockImplementation();
      mockedService.updateRecord.mockImplementationOnce(async (vehicleId, id) => {
        await remove!(vehicleId, id);
        return apiHttpError(404, { code: "serviceNotFound" });
      });
      await renderPage(
        ["/vehicles", "/vehicles/42", "/vehicles/42/services/3/edit"],
        "Editar service"
      );
      await save(setupUser());
      await expectClosed();
      expect(await screen.findByRole("alert")).toHaveTextContent(
        "Este service fue eliminado desde otro dispositivo."
      );
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(screen.queryByText("Rotación de cubiertas")).not.toBeInTheDocument();
    });

    it.each([
      ["new", ["/vehicles/42", "/vehicles/42/services/new"], "Agregar service"],
      ["edit", ["/vehicles/42", "/vehicles/42/services/3/edit"], "Editar service"],
    ])(
      "should go to Mis vehículos with vehicleDeletedElsewhere in %s mode",
      async (_mode, entries, title) => {
        mockVehicle(createMockVehicle());
        mockedService.addRecord.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
        mockedService.updateRecord.mockResolvedValue(
          apiHttpError(404, { code: "vehicleNotFound" })
        );
        await renderPage(entries, title);
        const user = setupUser();
        if (title === "Agregar service") await fillForm(user, validValues);
        await save(user);
        expect(
          await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
        ).toBeInTheDocument();
        expect(await screen.findByRole("alert")).toHaveTextContent(
          "Este vehículo fue eliminado desde otro dispositivo."
        );
      }
    );
  });
});
