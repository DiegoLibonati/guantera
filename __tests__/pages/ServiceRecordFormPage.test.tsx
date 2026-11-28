import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { MemoryRouter } from "react-router";

import type { RenderResult } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";
import type { StoredData } from "@/types/app";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import { GuanteraRouter } from "@/router/GuanteraRouter";

import {
  createMockEmptyStoredData,
  createMockStoredData,
  seedStoredData,
} from "@tests/__mocks__/storedData.mock";

const renderPage = (
  initialEntries: string[] = ["/", "/services/nuevo"],
  initialIndex = initialEntries.length - 1
): RenderResult => {
  return render(
    <MemoryRouter initialEntries={initialEntries} initialIndex={initialIndex}>
      <GuanteraProvider>
        <GuanteraRouter />
      </GuanteraProvider>
    </MemoryRouter>
  );
};

const setupUser = (): UserEvent => userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

const readKey = (): StoredData => JSON.parse(localStorage.getItem("guantera") ?? "") as StoredData;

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

const getList = (): HTMLElement => screen.getByRole("list");

describe("ServiceRecordFormPage", () => {
  beforeEach(() => {
    localStorage.clear();
    jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0), advanceTimers: true });
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("new record", () => {
    beforeEach(() => {
      seedStoredData(createMockEmptyStoredData());
    });

    describe("rendering", () => {
      it("should focus the heading on mount", () => {
        renderPage();
        expect(screen.getByRole("heading", { level: 1, name: "Cargar service" })).toHaveFocus();
      });

      it("should render the empty fields", () => {
        renderPage();
        const date = screen.getByLabelText("Fecha");
        expect(date).toHaveValue("");
        expect(date).toHaveAccessibleDescription("DD/MM/AAAA");
        expect(date).not.toHaveAttribute("inputmode");
        expect(screen.getByLabelText("Kilometraje")).toHaveValue("");
        expect(screen.getByLabelText("Kilometraje")).toHaveAttribute("inputmode", "numeric");
        expect(screen.getByLabelText("Qué se hizo")).toHaveValue("");
        expect(screen.getByLabelText("Costo (opcional)")).toHaveValue("");
        expect(screen.getByLabelText("Costo (opcional)")).toHaveAttribute("inputmode", "decimal");
      });

      it("should have Guardar and Cancelar", () => {
        renderPage();
        expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
      });

      it("should have no accessibility violations", async () => {
        const { container } = renderPage();
        expect(await axe(container)).toHaveNoViolations();
      });
    });

    describe("saving", () => {
      it("should save and show the record in the list", async () => {
        renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
        const list = getList();
        expect(within(list).getByText("15/03/2026")).toBeInTheDocument();
        expect(within(list).getByText("45.000 km")).toBeInTheDocument();
        expect(within(list).getByText("Cambio de aceite y filtro de aceite")).toBeInTheDocument();
        expect(within(list).getByText("$ 85.000,00")).toBeInTheDocument();
      });

      it("should show the dash with an empty cost", async () => {
        renderPage();
        const user = setupUser();
        await fillForm(user, { ...validValues, cost: "" });
        await save(user);
        expect(within(getList()).getByText("—")).toBeInTheDocument();
      });

      it.each(["85000.50", "$ 85.000,50"])("should accept the cost %p", async (cost) => {
        renderPage();
        const user = setupUser();
        await fillForm(user, { ...validValues, cost });
        await save(user);
        expect(within(getList()).getByText("$ 85.000,50")).toBeInTheDocument();
      });

      it("should keep the record after rendering again", async () => {
        const view = renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        view.unmount();
        renderPage(["/"]);
        expect(within(getList()).getByText("45.000 km")).toBeInTheDocument();
      });

      it("should go home when opened directly", async () => {
        renderPage(["/services/nuevo"]);
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      });

      it("should save the same record twice with different ids", async () => {
        renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await save(user);
        await user.click(screen.getByRole("button", { name: "Cargar service" }));
        await fillForm(user, validValues);
        await save(user);
        const stored = readKey();
        expect(stored.records.map((record) => record.id)).toEqual([1, 2]);
        expect(within(getList()).getAllByText("45.000 km")).toHaveLength(2);
      });
    });

    describe("errors", () => {
      it("should reject a future date", async () => {
        renderPage();
        const user = setupUser();
        await fillForm(user, { ...validValues, date: "29/11/2026" });
        await save(user);
        expect(screen.getByText("La fecha no puede ser posterior a hoy.")).toBeInTheDocument();
        expect(screen.getByLabelText("Fecha")).toHaveAttribute("aria-invalid", "true");
        expect(readKey().records).toEqual([]);
      });

      it("should reject a km with decimals", async () => {
        renderPage();
        const user = setupUser();
        await fillForm(user, { ...validValues, km: "45,5" });
        await save(user);
        expect(
          screen.getByText("El kilometraje tiene que ser un número entero, sin decimales.")
        ).toBeInTheDocument();
        expect(screen.getByLabelText("Kilometraje")).toHaveFocus();
        expect(readKey().records).toEqual([]);
      });

      it("should reject a work done with only spaces", async () => {
        renderPage();
        const user = setupUser();
        await fillForm(user, { ...validValues, workDone: "   " });
        await save(user);
        expect(screen.getByText("Ingresá qué se hizo.")).toBeInTheDocument();
        expect(screen.getByLabelText("Qué se hizo")).toHaveFocus();
        expect(readKey().records).toEqual([]);
      });

      it("should show the three required messages at once and focus Fecha", async () => {
        renderPage();
        const user = setupUser();
        await save(user);
        expect(screen.getByText("Ingresá la fecha del service.")).toBeInTheDocument();
        expect(screen.getByText("Ingresá el kilometraje.")).toBeInTheDocument();
        expect(screen.getByText("Ingresá qué se hizo.")).toBeInTheDocument();
        expect(screen.getByLabelText("Fecha")).toHaveFocus();
        expect(readKey().records).toEqual([]);
      });

      it("should reject emojis in work done", async () => {
        renderPage();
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
        expect(readKey().records).toEqual([]);
      });

      it("should reject an invalid cost and focus it", async () => {
        renderPage();
        const user = setupUser();
        await fillForm(user, { ...validValues, cost: "85000,555" });
        await save(user);
        expect(
          screen.getByText("El costo tiene que ser un monto en pesos, con hasta 2 decimales.")
        ).toBeInTheDocument();
        expect(screen.getByLabelText("Costo (opcional)")).toHaveFocus();
      });

      it("should show storageError and keep the values when saving fails", async () => {
        renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
          throw new DOMException("", "QuotaExceededError");
        });
        await save(user);
        expect(screen.getByRole("alert")).toHaveTextContent(
          "No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador."
        );
        expect(screen.getByLabelText("Fecha")).toHaveValue("15/03/2026");
        expect(screen.getByLabelText("Kilometraje")).toHaveValue("45000");
      });

      it("should have no accessibility violations with errors", async () => {
        const { container } = renderPage();
        const user = setupUser();
        await save(user);
        expect(await axe(container)).toHaveNoViolations();
      });
    });

    describe("cancel", () => {
      it("should go back without saving", async () => {
        renderPage();
        const user = setupUser();
        await fillForm(user, validValues);
        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
        expect(readKey().records).toEqual([]);
      });
    });
  });

  describe("lower km", () => {
    it("should save a record with fewer km than another one", async () => {
      seedStoredData({
        plate: "AB 123 CD",
        records: [{ id: 1, date: "2026-03-15", km: 45000, workDone: "Rotación", costCents: null }],
        nextId: 2,
      });
      renderPage();
      const user = setupUser();
      await fillForm(user, { date: "16/03/2026", km: "30000", workDone: "Cambio de correa" });
      await save(user);
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(readKey().records).toHaveLength(2);
      expect(within(getList()).getByText("30.000 km")).toBeInTheDocument();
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

  describe("with records", () => {
    it("should keep the other records when saving", async () => {
      seedStoredData(createMockStoredData());
      renderPage();
      const user = setupUser();
      await fillForm(user, validValues);
      await save(user);
      expect(readKey().records).toHaveLength(4);
      expect(readKey().nextId).toBe(5);
    });
  });

  describe("edit record", () => {
    beforeEach(() => {
      seedStoredData(createMockStoredData());
    });

    const editEntries = (id: string): string[] => ["/", `/services/${id}/editar`];

    it("should show the stored values", () => {
      renderPage(editEntries("3"));
      expect(screen.getByRole("heading", { level: 1, name: "Editar service" })).toHaveFocus();
      expect(screen.getByLabelText("Fecha")).toHaveValue("15/03/2026");
      expect(screen.getByLabelText("Kilometraje")).toHaveValue("45.000");
      expect(screen.getByLabelText("Qué se hizo")).toHaveValue("Rotación de cubiertas");
      expect(screen.getByLabelText("Costo (opcional)")).toHaveValue("$ 0,00");
    });

    it("should show the formatted cost of record 1", () => {
      renderPage(editEntries("1"));
      expect(screen.getByLabelText("Costo (opcional)")).toHaveValue("$ 85.000,00");
    });

    it("should leave the cost empty for record 2", () => {
      renderPage(editEntries("2"));
      expect(screen.getByLabelText("Costo (opcional)")).toHaveValue("");
      expect(screen.getByLabelText("Qué se hizo")).toHaveValue(
        "Service de los 30.000\nCambio de correa"
      );
    });

    it("should save the change keeping the id", async () => {
      renderPage(editEntries("3"));
      const user = setupUser();
      const km = screen.getByLabelText("Kilometraje");
      await user.clear(km);
      await user.type(km, "46000");
      await save(user);
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(within(getList()).getByText("46.000 km")).toBeInTheDocument();
      const stored = readKey();
      expect(stored.records.find((record) => record.id === 3)?.km).toBe(46000);
      expect(stored.records).toHaveLength(3);
      expect(stored.nextId).toBe(4);
    });

    it("should show the same messages with invalid data and not change anything", async () => {
      renderPage(editEntries("3"));
      const user = setupUser();
      const km = screen.getByLabelText("Kilometraje");
      await user.clear(km);
      await user.type(km, "45,5");
      await user.clear(screen.getByLabelText("Fecha"));
      await save(user);
      expect(screen.getByText("Ingresá la fecha del service.")).toBeInTheDocument();
      expect(
        screen.getByText("El kilometraje tiene que ser un número entero, sin decimales.")
      ).toBeInTheDocument();
      expect(readKey()).toEqual(createMockStoredData());
    });

    it("should move the record when its date changes", async () => {
      renderPage(editEntries("3"));
      const user = setupUser();
      const date = screen.getByLabelText("Fecha");
      await user.clear(date);
      await user.type(date, "01/01/2020");
      await save(user);
      const items = within(getList()).getAllByRole("listitem");
      expect(items.at(-1)).toHaveTextContent("01/01/2020");
      expect(items.at(-1)).toHaveTextContent("Rotación de cubiertas");
    });

    it("should not change anything with Cancelar", async () => {
      renderPage(editEntries("3"));
      const user = setupUser();
      await user.clear(screen.getByLabelText("Kilometraje"));
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(readKey()).toEqual(createMockStoredData());
    });

    it("should show storageError and keep the edited values when saving fails", async () => {
      renderPage(editEntries("3"));
      const user = setupUser();
      const km = screen.getByLabelText("Kilometraje");
      await user.clear(km);
      await user.type(km, "46000");
      jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
        throw new DOMException("", "QuotaExceededError");
      });
      await save(user);
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo guardar en este dispositivo. Probá de nuevo o usá otro navegador."
      );
      expect(km).toHaveValue("46000");
      expect(readKey()).toEqual(createMockStoredData());
    });

    it.each(["99", "abc"])("should redirect /services/%s/editar to the root", (id) => {
      renderPage(editEntries(id));
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
    });

    it("should go to the root when another tab deletes the record", () => {
      renderPage(editEntries("3"));
      const data = createMockStoredData();
      seedStoredData({ ...data, records: data.records.filter((record) => record.id !== 3) });
      act(() => {
        window.dispatchEvent(new StorageEvent("storage", { key: "guantera" }));
      });
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderPage(editEntries("2"));
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
