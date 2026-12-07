import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { MemoryRouter } from "react-router";

import type { RenderResult } from "@testing-library/react";
import type { VehicleSummary } from "@/types/app";

import VehicleCard from "@/components/VehicleCard/VehicleCard";

import { createMockVehicleSummary } from "@tests/__mocks__/vehicle.mock";

const renderComponent = (vehicle: VehicleSummary): RenderResult =>
  render(
    <MemoryRouter>
      <ul>
        <VehicleCard vehicle={vehicle} />
      </ul>
    </MemoryRouter>
  );

describe("VehicleCard", () => {
  it("should be a link to the vehicle with the plate, the count and the last service (RN7)", () => {
    renderComponent(
      createMockVehicleSummary({
        id: 7,
        plate: "AB 123 CD",
        recordCount: 5,
        lastRecord: { date: "2026-03-15", km: 45000 },
      })
    );
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/vehiculos/7");
    expect(link).toHaveTextContent("AB 123 CD");
    expect(link).toHaveTextContent("5 services");
    expect(link).toHaveTextContent("Último: 15/03/2026 · 45.000 km");
    expect(screen.getByText("AB 123 CD")).toHaveClass("plate", "plate--md");
  });

  it("should draw only chevron-right: no icon in the plate, the count nor the last service (RN2)", () => {
    renderComponent(
      createMockVehicleSummary({ recordCount: 5, lastRecord: { date: "2026-03-15", km: 45000 } })
    );
    const icons = screen.getByRole("link").querySelectorAll("svg");
    expect(icons).toHaveLength(1);
    expect(icons[0]).toHaveClass("lucide-chevron-right");
    expect(screen.getByText("AB 123 CD").querySelector("svg")).toBeNull();
  });

  it("should show Sin services and no last service without services", () => {
    renderComponent(createMockVehicleSummary({ recordCount: 0, lastRecord: null }));
    expect(screen.getByRole("link")).toHaveTextContent("Sin services");
    expect(screen.queryByText(/Último/)).not.toBeInTheDocument();
  });

  it("should show 1 service in singular", () => {
    renderComponent(createMockVehicleSummary({ recordCount: 1 }));
    expect(screen.getByText("1 service")).toBeInTheDocument();
  });

  it("should group the thousands of the count", () => {
    renderComponent(createMockVehicleSummary({ recordCount: 1000 }));
    expect(screen.getByText("1.000 services")).toBeInTheDocument();
  });

  it("should draw the arrow hidden from screen readers", () => {
    renderComponent(createMockVehicleSummary());
    const arrow = screen.getByRole("link").querySelector("svg");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
  });

  it("should draw the arrow with Icon at 20 px", () => {
    renderComponent(createMockVehicleSummary());
    const arrow = screen.getByRole("link").querySelector("svg.lucide-chevron-right");
    expect(arrow).toHaveClass("icon", "icon--control", "vehicle-card__arrow");
    expect(arrow).toHaveAttribute("stroke-width", "2.1");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
  });

  it("should be a list item", () => {
    renderComponent(createMockVehicleSummary());
    expect(screen.getByRole("listitem")).toContainElement(screen.getByRole("link"));
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent(createMockVehicleSummary());
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should have no accessibility violations without services", async () => {
    const { container } = renderComponent(
      createMockVehicleSummary({ recordCount: 0, lastRecord: null })
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
