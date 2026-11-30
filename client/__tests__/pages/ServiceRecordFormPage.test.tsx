import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import type { ApiResult } from "@/types/api";
import type { ServiceRecord, ServiceRecordData, Vehicle } from "@/types/app";

import VehicleService from "@/services/vehicleService";

import { renderApp } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockEmptyVehicle,
  createMockMe,
  createMockVehicle,
  deferred,
} from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const saveError = "No se pudo guardar. Revisá tu conexión e intentá de nuevo.";

const renderPage = async (
  initialEntries: string[] = ["/vehiculos/42", "/vehiculos/42/services/nuevo"],
  heading = "Cargar service"
): Promise<RenderResult> => {
  const result = renderApp(initialEntries);
  await screen.findByRole("heading", { level: 1, name: heading });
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
  if (values.date) await user.type(screen.getByLabelText("Fecha"), values.date);
  if (values.km) await user.type(screen.getByLabelText("Kilometraje"), values.km);
  if (values.workDone) await user.type(screen.getByLabelText("Qué se hizo"), values.workDone);
  if (values.cost) await user.type(screen.getByLabelText("Costo (opcional)"), values.cost);
};

const save = async (user: UserEvent): Promise<void> => {
  await user.click(screen.getByRole("button", { name: "Guardar" }));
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
  mockedService.getVehicle.mockResolvedValue(apiOk(vehicle));
};

let nextId = 100;

const echoAdd = (): void => {
  mockedService.addRecord.mockImplementation((_vehicleId, _requestId, data) =>
    Promise.resolve(apiOk({ id: nextId++, ...data }, 201))
  );
};

const echoUpdate = (): void => {
  mockedService.updateRecord.mockImplementation((_vehicleId, id, data) =>
    Promise.resolve(apiOk({ id, ...data }))
  );
};

describe("ServiceRecordFormPage", () => {
  beforeEach(() => {
    nextId = 100;
    jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0), advanceTimers: true });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("new record", () => {
    beforeEach(() => {
      mockVehicle(createMockEmptyVehicle());
      echoAdd();
    });

    describe("rendering", () => {
      it("should focus the heading on mount", async () => {
        await renderPage();
        expect(screen.getByRole("heading", { level: 1, name: "Cargar service" })).toHaveFocus();
      });

      it("should render the empty fields", async () => {
        await renderPage();
        const date = screen.getByLabelText("Fecha");
        expect(date).toHaveValue("");
        expect(date).toHaveAccessibleDescription("DD/MM/AAAA");
        expect(screen.getByLabelText("Kilometraje")).toHaveAttribute("inputmode", "numeric");
        expect(screen.getByLabelText("Qué se hizo")).toHaveValue("");
        expect(screen.getByLabelText("Costo (opcional)")).toHaveAttribute("inputmode", "decimal");
      });

      it("should have no accessibility violations", async () => {
        const { container } = await renderPage();
        expect(await axe(container)).toHaveNoViolations();
      });
    });

    describe("saving", () => {
      it("should save with addRecord and show the record in the list", async () => {
        await renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        const list = await findList();
        expect(mockedService.addRecord).toHaveBeenCalledWith(42, expect.any(String), validData);
        expect(within(list).getByText("15/03/2026")).toBeInTheDocument();
        expect(within(list).getByText("45.000 km")).toBeInTheDocument();
        expect(within(list).getByText("$ 85.000,00")).toBeInTheDocument();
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

      it("should use another requestId in another form", async () => {
        await renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        await user.click(await screen.findByRole("button", { name: "Cargar service" }));
        await screen.findByRole("heading", { level: 1, name: "Cargar service" });
        await fillForm(user, validValues);
        await save(user);
        await findList();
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
        await findList();
        const [first, second] = mockedService.addRecord.mock.calls;
        expect(first?.[1]).toBe(second?.[1]);
      });

      it("should call addRecord once with two quick taps while waiting", async () => {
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
      it("should reject a future date", async () => {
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
        await save(user);
        expect(screen.getByText("Ingresá la fecha del service.")).toBeInTheDocument();
        expect(screen.getByText("Ingresá el kilometraje.")).toBeInTheDocument();
        expect(screen.getByText("Ingresá qué se hizo.")).toBeInTheDocument();
        expect(screen.getByLabelText("Fecha")).toHaveFocus();
        expect(mockedService.addRecord).not.toHaveBeenCalled();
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

      it("should show saveError and keep the four fields without connection", async () => {
        mockedService.addRecord.mockResolvedValue(apiNetworkError());
        await renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        await waitFor(() => {
          expect(screen.getByRole("alert")).toHaveTextContent(saveError);
        });
        expect(screen.getByLabelText("Fecha")).toHaveValue("15/03/2026");
        expect(screen.getByLabelText("Kilometraje")).toHaveValue("45000");
        expect(screen.getByLabelText("Qué se hizo")).toHaveValue(
          "Cambio de aceite y filtro de aceite"
        );
        expect(screen.getByLabelText("Costo (opcional)")).toHaveValue("85000");
      });

      it("should not show anything in the page with sessionClosed", async () => {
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
        await save(user);
        expect(await axe(container)).toHaveNoViolations();
      });
    });

    describe("back to the vehicle (FR-005, R9)", () => {
      it("should go to the vehicle when saving after opening the form directly", async () => {
        await renderPage(["/vehiculos/42/services/nuevo"]);
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        expect(
          await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
        ).toBeInTheDocument();
        expect(screen.queryByRole("heading", { level: 1, name: "Mis vehículos" })).toBeNull();
      });

      it("should go to the vehicle with Cancelar after opening the form directly", async () => {
        await renderPage(["/vehiculos/42/services/nuevo"]);
        const user = setupUser();
        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(
          await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
        ).toBeInTheDocument();
        expect(mockedService.addRecord).not.toHaveBeenCalled();
      });

      it("should go back in the history when it came from Mis vehículos", async () => {
        await renderPage(["/", "/vehiculos/42/services/nuevo"]);
        const user = setupUser();
        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(
          await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
        ).toBeInTheDocument();
      });

      it("should not have Volver a Mis vehículos", async () => {
        await renderPage();
        expect(
          screen.queryByRole("button", { name: "Volver a Mis vehículos" })
        ).not.toBeInTheDocument();
      });
    });

    describe("cancel", () => {
      it("should go back without saving", async () => {
        await renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(
          await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
        ).toBeInTheDocument();
        expect(mockedService.addRecord).not.toHaveBeenCalled();
      });
    });
  });

  describe("edit record", () => {
    beforeEach(() => {
      mockVehicle(createMockVehicle());
      echoUpdate();
    });

    const editEntries = (id: string): string[] => [
      "/vehiculos/42",
      `/vehiculos/42/services/${id}/editar`,
    ];

    const renderEdit = (id: string): Promise<RenderResult> =>
      renderPage(editEntries(id), "Editar service");

    it("should show the stored values", async () => {
      await renderEdit("3");
      expect(screen.getByRole("heading", { level: 1, name: "Editar service" })).toHaveFocus();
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

    it("should save the change with updateRecord keeping the id", async () => {
      await renderEdit("3");
      const user = setupUser();
      const km = screen.getByLabelText("Kilometraje");
      await user.clear(km);
      await user.type(km, "46000");
      await save(user);
      expect(within(await findList()).getByText("46.000 km")).toBeInTheDocument();
      expect(mockedService.updateRecord).toHaveBeenCalledWith(42, 3, {
        date: "2026-03-15",
        km: 46000,
        workDone: "Rotación de cubiertas",
        costCents: 0,
      });
    });

    it("should move the record when its date changes", async () => {
      await renderEdit("3");
      const user = setupUser();
      const date = screen.getByLabelText("Fecha");
      await user.clear(date);
      await user.type(date, "01/01/2020");
      await save(user);
      const items = within(await findList()).getAllByRole("listitem");
      expect(items.at(-1)).toHaveTextContent("01/01/2020");
      expect(items.at(-1)).toHaveTextContent("Rotación de cubiertas");
    });

    it("should not change anything with Cancelar", async () => {
      await renderEdit("3");
      const user = setupUser();
      await user.clear(screen.getByLabelText("Kilometraje"));
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
      ).toBeInTheDocument();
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

    it.each(["999999", "abc"])(
      "should show L8 for /vehiculos/42/services/%s/editar without data of the vehicle (R11)",
      async (id) => {
        renderApp(editEntries(id));
        expect(
          await screen.findByRole("heading", { level: 1, name: "No encontramos lo que buscás." })
        ).toHaveFocus();
        expect(screen.queryByText("AB 123 CD")).not.toBeInTheDocument();
        expect(screen.queryByText("Rotación de cubiertas")).not.toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Volver a Mis vehículos" })).toBeInTheDocument();
      }
    );

    it.each(["Guardar", "Cancelar"])(
      "should go to the vehicle with %s after opening the form directly",
      async (button) => {
        await renderPage(["/vehiculos/42/services/3/editar"], "Editar service");
        const user = setupUser();
        await user.click(screen.getByRole("button", { name: button }));
        expect(
          await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
        ).toBeInTheDocument();
      }
    );

    it("should not have Volver a Mis vehículos", async () => {
      await renderEdit("3");
      expect(
        screen.queryByRole("button", { name: "Volver a Mis vehículos" })
      ).not.toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderEdit("2");
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("changes from another device (RN5)", () => {
    it("should go to the vehicle with serviceDeletedElsewhere and without that service", async () => {
      mockVehicle(createMockVehicle());
      mockedService.updateRecord.mockResolvedValue(apiHttpError(404, { code: "serviceNotFound" }));
      await renderPage(["/", "/vehiculos/42/services/3/editar"], "Editar service");
      await save(setupUser());
      expect(
        await screen.findByText("Este service fue eliminado desde otro dispositivo.")
      ).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(screen.queryByText("Rotación de cubiertas")).not.toBeInTheDocument();
    });

    it.each([
      ["new", ["/vehiculos/42", "/vehiculos/42/services/nuevo"], "Cargar service"],
      ["edit", ["/vehiculos/42", "/vehiculos/42/services/3/editar"], "Editar service"],
    ])(
      "should go to Mis vehículos with vehicleDeletedElsewhere in %s mode",
      async (_mode, entries, heading) => {
        mockVehicle(createMockVehicle());
        mockedService.addRecord.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
        mockedService.updateRecord.mockResolvedValue(
          apiHttpError(404, { code: "vehicleNotFound" })
        );
        await renderPage(entries, heading);
        const user = setupUser();
        if (heading === "Cargar service") await fillForm(user, validValues);
        await save(user);
        expect(
          await screen.findByText("Este vehículo fue eliminado desde otro dispositivo.")
        ).toHaveAttribute("role", "alert");
        expect(
          screen.getByRole("heading", { level: 1, name: "Mis vehículos" })
        ).toBeInTheDocument();
      }
    );
  });
});
