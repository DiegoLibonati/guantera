import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ServiceRecord } from "@/types/app";

import ServiceRecordItem from "@/components/ServiceRecordItem/ServiceRecordItem";

import { createMockStoredData } from "@tests/__mocks__/storedData.mock";

const getRecord = (id: number): ServiceRecord => {
  const record = createMockStoredData().records.find((item) => item.id === id);
  if (!record) throw new Error("sin record");
  return record;
};

const mockOnEdit = jest.fn();
const mockOnDelete = jest.fn();

const renderComponent = (record: ServiceRecord): RenderResult => {
  return render(
    <ul>
      <ServiceRecordItem record={record} onEdit={mockOnEdit} onDelete={mockOnDelete} />
    </ul>
  );
};

const getValues = (): string[] =>
  Array.from(document.querySelectorAll("dd")).map((dd) => dd.textContent);

describe("ServiceRecordItem", () => {
  it("should render a list item with a description list", () => {
    renderComponent(getRecord(1));
    const item = screen.getByRole("listitem");
    expect(item.querySelector("dl")).toBeInTheDocument();
  });

  it("should have visually hidden terms", () => {
    renderComponent(getRecord(1));
    const terms = Array.from(document.querySelectorAll("dt"));
    expect(terms.map((dt) => dt.textContent)).toEqual([
      "Fecha",
      "Kilometraje",
      "Qué se hizo",
      "Costo",
    ]);
    terms.forEach((dt) => {
      expect(dt).toHaveClass("visually-hidden");
    });
  });

  it("should show the formatted values", () => {
    renderComponent(getRecord(1));
    expect(getValues()).toEqual([
      "15/03/2026",
      "45.200 km",
      "Cambio de aceite y filtro de aceite",
      "$ 85.000,00",
    ]);
  });

  it("should show the dash without cost and keep line breaks", () => {
    renderComponent(getRecord(2));
    const values = getValues();
    expect(values[3]).toBe("—");
    expect(values[2]).toBe("Service de los 30.000\nCambio de correa");
    const item = screen.getByRole("listitem");
    expect(within(item).getByText(/Service de los 30\.000/)).toHaveClass(
      "service-record-item__work-done"
    );
  });

  it("should show a zero cost", () => {
    renderComponent(getRecord(3));
    expect(getValues()[3]).toBe("$ 0,00");
  });

  it("should identify the date and km values", () => {
    renderComponent(getRecord(3));
    expect(document.getElementById("service-record-3-date")).toHaveTextContent("15/03/2026");
    expect(document.getElementById("service-record-3-km")).toHaveTextContent("45.000 km");
  });

  it("should have Editar and Eliminar buttons", () => {
    renderComponent(getRecord(1));
    expect(screen.getByRole("button", { name: "Editar" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeInTheDocument();
  });

  it("should describe both buttons with the date and the km", () => {
    renderComponent(getRecord(3));
    expect(screen.getByRole("button", { name: "Editar" })).toHaveAccessibleDescription(
      "15/03/2026 45.000 km"
    );
    expect(screen.getByRole("button", { name: "Eliminar" })).toHaveAccessibleDescription(
      "15/03/2026 45.000 km"
    );
  });

  it("should call onEdit when Editar is clicked", async () => {
    renderComponent(getRecord(1));
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Editar" }));
    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnDelete).not.toHaveBeenCalled();
  });

  it("should call onDelete with the button when Eliminar is clicked", async () => {
    renderComponent(getRecord(1));
    const user = userEvent.setup();
    const button = screen.getByRole("button", { name: "Eliminar" });
    await user.click(button);
    expect(mockOnDelete).toHaveBeenCalledWith(button);
    expect(mockOnEdit).not.toHaveBeenCalled();
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent(getRecord(2));
    expect(await axe(container)).toHaveNoViolations();
  });
});
