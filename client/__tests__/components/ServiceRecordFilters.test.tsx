import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ServiceRecordFiltersProps } from "@/types/props";

import ServiceRecordFilters from "@/components/ServiceRecordFilters/ServiceRecordFilters";

const mockOnQueryChange = jest.fn();
const mockOnClear = jest.fn();
const mockOnYearChange = jest.fn();

const renderComponent = (props: Partial<ServiceRecordFiltersProps> = {}): RenderResult =>
  render(
    <ServiceRecordFilters
      query=""
      onQueryChange={mockOnQueryChange}
      year=""
      years={[2026, 2024]}
      onYearChange={mockOnYearChange}
      filtering={false}
      shown={3}
      total={3}
      onClear={mockOnClear}
      {...props}
    />
  );

describe("ServiceRecordFilters", () => {
  it("should have a search field with its accessible name, example text and search key (RN6)", () => {
    renderComponent();
    const search = screen.getByRole("searchbox", { name: "Buscar en los services" });
    expect(search).toHaveAttribute("type", "search");
    expect(search).toHaveAttribute("placeholder", "Buscar en los services");
    expect(search).toHaveAttribute("enterkeyhint", "search");
  });

  it("should draw the magnifying glass with Icon, hidden from screen readers (CA17)", () => {
    const { container } = renderComponent();
    const search = container.querySelector("svg.lucide-search");
    expect(search).toHaveClass("icon", "icon--control", "service-record-filters__icon");
    expect(search).toHaveAttribute("aria-hidden", "true");
  });

  it("should draw its own arrow after the year filter, hidden from screen readers (RN6)", () => {
    renderComponent();
    const arrow = screen.getByRole("combobox", { name: "Año" }).nextElementSibling;
    expect(arrow?.tagName.toLowerCase()).toBe("svg");
    expect(arrow).toHaveClass("icon", "icon--control", "lucide-chevron-down");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
  });

  it("should draw calendar before the year filter, hidden from screen readers (CA17)", () => {
    renderComponent();
    const calendar = screen.getByRole("combobox", { name: "Año" }).previousElementSibling;
    expect(calendar?.tagName.toLowerCase()).toBe("svg");
    expect(calendar).toHaveClass(
      "icon",
      "icon--control",
      "service-record-filters__year-calendar",
      "lucide-calendar"
    );
    expect(calendar).toHaveAttribute("aria-hidden", "true");
  });

  it("should give the focus only to the search and the year (CL9)", async () => {
    renderComponent();
    const user = userEvent.setup();
    await user.tab();
    expect(screen.getByRole("searchbox")).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("combobox", { name: "Año" })).toHaveFocus();
    await user.tab();
    expect(document.body).toHaveFocus();
  });

  it("should draw x in Limpiar filtros (CA14, CL14)", () => {
    renderComponent({ filtering: true, shown: 1, total: 3 });
    const clear = screen.getByRole("button", { name: "Limpiar filtros" });
    expect(clear).toHaveAttribute("id", "clear-filters");
    expect(clear.firstElementChild).toHaveClass("icon", "action__icon", "lucide-x");
    expect(screen.getByText("Mostrando 1 de 3 services").querySelector("svg")).toBeNull();
  });

  it("should accept up to 500 characters in the search (research R3)", () => {
    renderComponent();
    expect(screen.getByRole("searchbox")).toHaveAttribute("maxlength", "500");
  });

  it("should call onQueryChange while typing", async () => {
    renderComponent();
    const user = userEvent.setup();
    await user.type(screen.getByRole("searchbox"), "a");
    expect(mockOnQueryChange).toHaveBeenCalledWith("a");
  });

  it("should show the value of query", () => {
    renderComponent({ query: "aceite" });
    expect(screen.getByRole("searchbox")).toHaveValue("aceite");
  });

  it("should forward searchRef to the search field", () => {
    const ref = { current: null as HTMLInputElement | null };
    renderComponent({ searchRef: ref });
    expect(ref.current).toBe(screen.getByRole("searchbox"));
  });

  it("should have a select labeled Año with Todos los años and the years it receives as numbers (RN14)", () => {
    renderComponent();
    const select = screen.getByRole("combobox", { name: "Año" });
    const options = Array.from(select.querySelectorAll("option")).map((option) => [
      option.value,
      option.textContent,
    ]);
    expect(options).toEqual([
      ["", "Todos los años"],
      ["2026", "2026"],
      ["2024", "2024"],
    ]);
    expect(select).toHaveValue("");
  });

  it("should call onYearChange when choosing a year", async () => {
    renderComponent();
    const user = userEvent.setup();
    await user.selectOptions(screen.getByRole("combobox", { name: "Año" }), "2024");
    expect(mockOnYearChange).toHaveBeenCalledWith("2024");
  });

  it("should show the year chosen", () => {
    renderComponent({ year: "2026" });
    expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("2026");
  });

  it("should have no accessibility violations with a year chosen", async () => {
    const { container } = renderComponent({ year: "2026", filtering: true, shown: 2 });
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should show the count in a status region and Limpiar filtros while filtering (RN15)", async () => {
    renderComponent({ filtering: true, shown: 2, total: 12 });
    expect(screen.getByRole("status")).toHaveTextContent("Mostrando 2 de 12 services");
    const clear = screen.getByRole("button", { name: "Limpiar filtros" });
    expect(clear).toHaveClass("action--secondary");
    const user = userEvent.setup();
    await user.click(clear);
    expect(mockOnClear).toHaveBeenCalledTimes(1);
  });

  it("should count the matches over every service of the vehicle (FR-007)", () => {
    renderComponent({ filtering: true, shown: 15, total: 37 });
    expect(screen.getByRole("status")).toHaveTextContent("Mostrando 15 de 37 services");
  });

  it("should group thousands in the count", () => {
    renderComponent({ filtering: true, shown: 200, total: 1000 });
    expect(screen.getByRole("status")).toHaveTextContent("Mostrando 200 de 1.000 services");
  });

  it("should not show the count nor Limpiar filtros without active filters", () => {
    renderComponent();
    expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).not.toBeInTheDocument();
  });

  it("should not show the count when nothing matches (CL16)", () => {
    renderComponent({ filtering: true, shown: 0, total: 12 });
    expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Limpiar filtros" })).not.toBeInTheDocument();
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent({ query: "aceite", filtering: true, shown: 1 });
    expect(await axe(container)).toHaveNoViolations();
  });
});
