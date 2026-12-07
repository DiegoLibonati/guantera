import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ServiceRecord } from "@/types/app";

import ServiceRecordItem from "@/components/ServiceRecordItem/ServiceRecordItem";

import { HOVER_QUERY } from "@/constants/vars";

import { setMediaQuery } from "@tests/__mocks__/matchMedia.mock";
import { createMockVehicle } from "@tests/__mocks__/vehicle.mock";

const getRecord = (id: number): ServiceRecord => {
  const record = createMockVehicle().records.find((item) => item.id === id);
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
      "Costo",
      "Kilometraje",
      "Qué se hizo",
    ]);
    terms.forEach((dt) => {
      expect(dt).toHaveClass("visually-hidden");
    });
  });

  it("should show the date and the cost first, then the km and then the work done (RN7)", () => {
    renderComponent(getRecord(1));
    expect(getValues()).toEqual([
      "15/03/2026",
      "$ 85.000,00",
      "45.200 km",
      "Cambio de aceite y filtro de aceite",
    ]);
  });

  it("should put the date and the cost in the first line and the km in the second", () => {
    renderComponent(getRecord(1));
    expect(screen.getByText("15/03/2026")).toHaveClass("service-record-item__date");
    expect(screen.getByText("$ 85.000,00")).toHaveClass("service-record-item__cost");
    expect(screen.getByText("45.200 km")).toHaveClass("service-record-item__km");
  });

  it("should show the whole work done of 500 characters", () => {
    const workDone = `${"a".repeat(480)}\nfin`;
    renderComponent({ ...getRecord(1), workDone });
    expect(getValues()[3]).toBe(workDone);
  });

  it("should show the dash without cost and keep line breaks", () => {
    renderComponent(getRecord(2));
    const values = getValues();
    expect(values[1]).toBe("—");
    expect(values[3]).toBe("Service de los 30.000\nCambio de correa");
    const item = screen.getByRole("listitem");
    expect(within(item).getByText(/Service de los 30\.000/)).toHaveClass(
      "service-record-item__work-done"
    );
  });

  it("should show a zero cost", () => {
    renderComponent(getRecord(3));
    expect(getValues()[1]).toBe("$ 0,00");
  });

  it("should not identify the date and km values, which the buttons no longer use (R12)", () => {
    renderComponent(getRecord(3));
    expect(document.getElementById("service-record-3-date")).toBeNull();
    expect(document.getElementById("service-record-3-km")).toBeNull();
  });

  it("should have the pencil and the trash can named with the date and the km (CA6, CA8)", () => {
    renderComponent(getRecord(3));
    const edit = screen.getByRole("button", { name: "Editar service del 15/03/2026 a 45.000 km" });
    const remove = screen.getByRole("button", {
      name: "Eliminar service del 15/03/2026 a 45.000 km",
    });
    expect(edit).toHaveAttribute("id", "service-record-3-edit");
    expect(remove).toHaveAttribute("id", "service-record-3-delete");
    expect(edit).toHaveClass("action--text", "icon-button");
    expect(remove).toHaveClass("action--dangerText", "icon-button");
    expect(edit.querySelector("svg.lucide-pencil")).toBeInTheDocument();
    expect(remove.querySelector("svg.lucide-trash-2")).toBeInTheDocument();
  });

  it("should not show the words Editar and Eliminar nor describe the buttons", () => {
    renderComponent(getRecord(3));
    expect(screen.queryByText("Editar")).not.toBeInTheDocument();
    expect(screen.queryByText("Eliminar")).not.toBeInTheDocument();
    screen.getAllByRole("button").forEach((button) => {
      expect(button).toHaveTextContent(/^$/);
      expect(button).not.toHaveAttribute("aria-describedby");
    });
  });

  it("should name differently two services of the same day (CL1)", () => {
    render(
      <ul>
        <ServiceRecordItem record={getRecord(3)} onEdit={mockOnEdit} onDelete={mockOnDelete} />
        <ServiceRecordItem record={getRecord(1)} onEdit={mockOnEdit} onDelete={mockOnDelete} />
      </ul>
    );
    expect(
      screen.getByRole("button", { name: "Editar service del 15/03/2026 a 45.000 km" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Editar service del 15/03/2026 a 45.200 km" })
    ).toBeInTheDocument();
  });

  it("should call onEdit when the pencil is clicked", async () => {
    renderComponent(getRecord(1));
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: /^Editar service/ }));
    expect(mockOnEdit).toHaveBeenCalledTimes(1);
    expect(mockOnDelete).not.toHaveBeenCalled();
  });

  it("should call onDelete with the button when the trash can is clicked", async () => {
    renderComponent(getRecord(1));
    const user = userEvent.setup();
    const button = screen.getByRole("button", { name: /^Eliminar service/ });
    await user.click(button);
    expect(mockOnDelete).toHaveBeenCalledWith(button);
    expect(mockOnEdit).not.toHaveBeenCalled();
  });

  describe("tooltip", () => {
    beforeEach(() => {
      jest.useFakeTimers();
      setMediaQuery(HOVER_QUERY, true);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should show the name of the pencil after 500 ms with the mouse (CA7)", async () => {
      renderComponent(getRecord(3));
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      await user.hover(screen.getByRole("button", { name: /^Editar service/ }));
      act(() => {
        jest.advanceTimersByTime(500);
      });

      expect(document.querySelector(".tooltip")).toHaveTextContent(
        /^Editar service del 15\/03\/2026 a 45\.000 km$/
      );
    });
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent(getRecord(2));
    expect(await axe(container)).toHaveNoViolations();
  });
});
