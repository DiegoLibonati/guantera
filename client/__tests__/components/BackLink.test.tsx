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
    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveClass("action", "action--text");
  });

  it("should keep the arrow hidden from screen readers and outside the underlined text (RN1)", () => {
    renderComponent();
    const link = screen.getByRole("link", { name: "Mis vehículos" });
    const arrow = link.firstElementChild;
    const text = link.lastElementChild;
    expect(arrow).toHaveTextContent("←");
    expect(arrow).toHaveAttribute("aria-hidden", "true");
    expect(text).not.toBe(arrow);
    expect(text).toHaveTextContent("Mis vehículos");
    expect(text).toHaveClass("back-link__text");
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent();
    expect(await axe(container)).toHaveNoViolations();
  });
});
