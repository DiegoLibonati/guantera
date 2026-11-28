import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ActionProps } from "@/types/props";

import Action from "@/components/Action/Action";

const mockOnClick = jest.fn();

const renderComponent = (props: Partial<ActionProps> = {}): RenderResult => {
  const defaultProps: ActionProps = {
    id: "test-action",
    onClick: mockOnClick,
    children: "Guardar",
    ...props,
  };
  return render(<Action {...defaultProps} />);
};

describe("Action", () => {
  describe("rendering", () => {
    it("should use the visible text as accessible name without ariaLabel", () => {
      renderComponent();
      expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
    });

    it("should use ariaLabel as accessible name when provided", () => {
      renderComponent({ ariaLabel: "Guardar el service" });
      expect(screen.getByRole("button", { name: "Guardar el service" })).toBeInTheDocument();
    });

    it("should render with the provided id", () => {
      renderComponent({ id: "my-button" });
      expect(screen.getByRole("button")).toHaveAttribute("id", "my-button");
    });

    it("should render with the action class and the extra className", () => {
      renderComponent({ className: "extra-class" });
      expect(screen.getByRole("button")).toHaveClass("action", "extra-class");
    });

    it("should have only the action class without className", () => {
      renderComponent();
      expect(screen.getByRole("button").className).toBe("action");
    });

    it("should have type button by default", () => {
      renderComponent();
      expect(screen.getByRole("button")).toHaveAttribute("type", "button");
    });

    it("should have type submit when requested", () => {
      renderComponent({ type: "submit" });
      expect(screen.getByRole("button")).toHaveAttribute("type", "submit");
    });

    it("should not have aria-disabled without ariaDisabled", () => {
      renderComponent();
      expect(screen.getByRole("button")).not.toHaveAttribute("aria-disabled");
    });

    it("should pass ariaDescribedBy to aria-describedby", () => {
      renderComponent({ ariaDescribedBy: "first second" });
      expect(screen.getByRole("button")).toHaveAttribute("aria-describedby", "first second");
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderComponent();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("behavior", () => {
    it("should call onClick when clicked", async () => {
      renderComponent();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button"));
      expect(mockOnClick).toHaveBeenCalledTimes(1);
    });

    it("should have aria-disabled and ignore clicks with ariaDisabled", async () => {
      renderComponent({ ariaDisabled: true });
      const user = userEvent.setup();
      const button = screen.getByRole("button");
      expect(button).toHaveAttribute("aria-disabled", "true");
      await user.click(button);
      expect(mockOnClick).not.toHaveBeenCalled();
    });

    it("should not fail when clicked without onClick", async () => {
      render(<Action id="no-handler">Cancelar</Action>);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
    });
  });
});
