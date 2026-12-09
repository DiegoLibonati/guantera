import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { MemoryRouter } from "react-router";

import type { RenderResult } from "@testing-library/react";

import BackLink from "@/components/BackLink/BackLink";

const renderComponent = (): RenderResult =>
  render(
    <MemoryRouter>
      <BackLink />
    </MemoryRouter>
  );

describe("BackLink", () => {
  it("should be a link to Mis vehículos with the look of a text button (FR-018)", () => {
    renderComponent();
    const link = screen.getByRole("link", { name: "Mis vehículos" });
    expect(link).toHaveAttribute("href", "/vehicles");
    expect(link).toHaveClass("action", "action--text");
  });

  it("should draw arrow-left before the text, hidden from screen readers (CA16, R11)", () => {
    renderComponent();
    const link = screen.getByRole("link", { name: "Mis vehículos" });
    const arrow = link.firstElementChild;
    expect(arrow?.tagName.toLowerCase()).toBe("svg");
    expect(arrow).toHaveClass("icon", "icon--control", "action__icon", "lucide-arrow-left");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
  });

  it("should be named exactly Mis vehículos, without the ← character", () => {
    renderComponent();
    const link = screen.getByRole("link", { name: "Mis vehículos" });
    expect(link).toHaveTextContent(/^Mis vehículos$/);
    expect(link.textContent).not.toContain("←");
  });

  it("should not have the old text wrapper", () => {
    const { container } = renderComponent();
    expect(container.querySelector(".back-link__text")).toBeNull();
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent();
    expect(await axe(container)).toHaveNoViolations();
  });
});
