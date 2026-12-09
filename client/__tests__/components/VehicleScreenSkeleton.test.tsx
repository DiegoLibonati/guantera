import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { MemoryRouter } from "react-router";

import type { RenderResult } from "@testing-library/react";

import VehicleScreenSkeleton from "@/components/VehicleScreenSkeleton/VehicleScreenSkeleton";

const renderComponent = (plate: string | null): RenderResult =>
  render(
    <MemoryRouter>
      <VehicleScreenSkeleton plate={plate} />
    </MemoryRouter>
  );

describe("VehicleScreenSkeleton", () => {
  it("should have Mis vehículos as a link to /vehicles with arrow-left hidden", () => {
    renderComponent("AB 123 CD");
    const back = screen.getByRole("link", { name: "Mis vehículos" });
    expect(back).toHaveAttribute("href", "/vehicles");
    expect(back.querySelector("svg.lucide-arrow-left")).toHaveAttribute("aria-hidden", "true");
  });

  it("should show the plate it receives as a big plate", () => {
    const { container } = renderComponent("AB 123 CD");
    expect(screen.getByText("AB 123 CD")).toHaveClass("plate", "plate--lg");
    expect(container.querySelector(".vehicle-screen-skeleton__plate")).toBeNull();
  });

  it("should show a gray block hidden from screen readers without a plate", () => {
    const { container } = renderComponent(null);
    expect(container.querySelector(".vehicle-screen-skeleton__plate")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
  });

  it("should show 3 gray service cards with Cargando…", () => {
    const { container } = renderComponent(null);
    expect(container.querySelectorAll(".skeleton-list--service .skeleton-list__card")).toHaveLength(
      3
    );
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
  });

  it.each(["AB 123 CD", null])("should have no accessibility violations with %p", async (plate) => {
    const { container } = renderComponent(plate);
    expect(await axe(container)).toHaveNoViolations();
  });
});
