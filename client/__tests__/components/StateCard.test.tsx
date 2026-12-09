import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { Car } from "lucide-react";
import { MemoryRouter, Link } from "react-router";

import type { RenderResult } from "@testing-library/react";
import type { StateCardProps } from "@/types/props";

import Action from "@/components/Action/Action";
import StateCard from "@/components/StateCard/StateCard";

const renderComponent = (props: Partial<StateCardProps> = {}): RenderResult =>
  render(
    <MemoryRouter>
      <StateCard
        icon={Car}
        title="Todavía no agregaste ningún vehículo."
        text="Agregá la patente para empezar tu libreta."
        {...props}
      />
    </MemoryRouter>
  );

describe("StateCard", () => {
  it("should draw the icon hidden from screen readers", () => {
    const { container } = renderComponent();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("should draw the icon with Icon at 32 px and a stroke of 1.75 px", () => {
    const { container } = renderComponent();
    const icon = container.querySelector("svg");
    expect(icon).toHaveClass("icon", "icon--state", "state-card__icon", "lucide-car");
    expect(icon).toHaveAttribute("stroke-width", "1.3125");
  });

  it("should put the title in an h2 and the text below", () => {
    renderComponent();
    const title = screen.getByRole("heading", {
      level: 2,
      name: "Todavía no agregaste ningún vehículo.",
    });
    const text = screen.getByText("Agregá la patente para empezar tu libreta.");
    expect(title.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("should show the button it receives", () => {
    renderComponent({
      action: (
        <Action id="empty-add-vehicle" variant="primary">
          Agregar vehículo
        </Action>
      ),
    });
    expect(screen.getByRole("button", { name: "Agregar vehículo" })).toBeInTheDocument();
  });

  it("should show the link it receives", () => {
    renderComponent({
      action: (
        <Link to="/vehicles" className="action action--primary">
          Ir a Mis vehículos
        </Link>
      ),
    });
    expect(screen.getByRole("link", { name: "Ir a Mis vehículos" })).toHaveAttribute(
      "href",
      "/vehicles"
    );
  });

  it("should not draw anything in place of the button without one", () => {
    const { container } = renderComponent();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(container.querySelector(".state-card__action")).toBeNull();
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent({
      action: (
        <Action id="empty-add-vehicle" variant="primary">
          Agregar vehículo
        </Action>
      ),
    });
    expect(await axe(container)).toHaveNoViolations();
  });
});
