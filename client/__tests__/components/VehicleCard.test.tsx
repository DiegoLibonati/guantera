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
    expect(link).toHaveAttribute("href", "/vehicles/7");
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

  describe("current mileage (RN5 of v9)", () => {
    const withMileage = (): VehicleSummary =>
      createMockVehicleSummary({
        recordCount: 3,
        lastRecord: { date: "2026-03-15", km: 45000 },
        currentMileage: { km: 52300, date: "2026-12-08" },
      });

    const getMileage = (): Element | null => document.querySelector(".vehicle-card__mileage");

    it("should show the value between the plate and the count, with the hidden name and no date", () => {
      renderComponent(withMileage());
      const mileage = getMileage();
      expect(mileage).toHaveTextContent(/^Kilometraje actual: 52\.300 km$/);
      const hidden = mileage?.querySelector(".visually-hidden");
      expect(hidden).toHaveTextContent(/^Kilometraje actual:$/);
      const plate = screen.getByText("AB 123 CD");
      const count = screen.getByText("3 services");
      expect(plate.compareDocumentPosition(mileage!)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(mileage!.compareDocumentPosition(count)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      expect(screen.getByRole("link")).not.toHaveTextContent("08/12/2026");
      expect(screen.getByRole("link")).not.toHaveTextContent("Actualizado");
    });

    it("should read Kilometraje actual: 52.300 km between the plate and the count (escenario 3 of US3)", () => {
      renderComponent(withMileage());
      expect(screen.getByRole("link")).toHaveAccessibleName(
        "AB 123 CD Kilometraje actual: 52.300 km 3 services Último: 15/03/2026 · 45.000 km"
      );
    });

    it("should not draw the line without current mileage, with the count right after the plate (CA13)", () => {
      renderComponent(createMockVehicleSummary({ currentMileage: null }));
      expect(getMileage()).toBeNull();
      expect(screen.getByRole("link")).not.toHaveTextContent("Kilometraje actual");
      const plate = screen.getByText("AB 123 CD");
      expect(plate.nextElementSibling).toHaveClass("vehicle-card__count");
    });

    it("should not draw icons in the line, only the arrow of the card (RN2 of v7)", () => {
      renderComponent(withMileage());
      expect(getMileage()?.querySelector("svg")).toBeNull();
      const icons = screen.getByRole("link").querySelectorAll("svg");
      expect(icons).toHaveLength(1);
      expect(icons[0]).toHaveClass("lucide-chevron-right");
    });

    it("should have no accessibility violations with current mileage", async () => {
      const { container } = renderComponent(withMileage());
      expect(await axe(container)).toHaveNoViolations();
    });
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
