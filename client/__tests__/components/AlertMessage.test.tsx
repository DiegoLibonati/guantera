import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { AlertMessageProps } from "@/types/props";

import AlertMessage from "@/components/AlertMessage/AlertMessage";

const TEXT = "Este vehículo fue eliminado desde otro dispositivo.";

const renderComponent = (props: Partial<AlertMessageProps> = {}): RenderResult =>
  render(<AlertMessage text={TEXT} {...props} />);

describe("AlertMessage", () => {
  it("should be a paragraph with alert-message and the className it receives", () => {
    const { container } = renderComponent({ className: "vehicle-page__alert" });
    const message = container.firstElementChild;
    expect(message?.tagName).toBe("P");
    expect(message).toHaveClass("alert-message", "vehicle-page__alert");
  });

  it("should draw circle-alert at 20 px hidden from screen readers, before the text", () => {
    const { container } = renderComponent();
    const message = container.firstElementChild;
    const icon = message?.querySelector("svg.lucide-circle-alert");
    expect(icon).toHaveClass("icon", "icon--control");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(message?.firstElementChild).toBe(icon);
    expect(message?.lastElementChild?.tagName).toBe("SPAN");
    expect(message?.lastElementChild).toHaveTextContent(TEXT);
  });

  it("should be an alert region with role alert", () => {
    renderComponent({ role: "alert" });
    expect(screen.getByRole("alert")).toHaveTextContent(TEXT);
  });

  it("should not be an alert region without role", () => {
    renderComponent();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("should announce only the message", () => {
    renderComponent({ role: "alert" });
    expect(screen.getByRole("alert")).toHaveTextContent(
      /^Este vehículo fue eliminado desde otro dispositivo\.$/
    );
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent({ role: "alert" });
    expect(await axe(container)).toHaveNoViolations();
  });
});
