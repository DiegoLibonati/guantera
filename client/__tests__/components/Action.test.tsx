import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { ChevronRight, Plus } from "lucide-react";

import type { RenderResult } from "@testing-library/react";
import type { ActionProps } from "@/types/props";

import Action from "@/components/Action/Action";

const mockOnClick = jest.fn();

const renderComponent = (props: Partial<ActionProps> = {}): RenderResult => {
  const defaultProps: ActionProps = {
    id: "test-action",
    variant: "primary",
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

    it("should have only the action classes without className", () => {
      renderComponent();
      expect(screen.getByRole("button").className).toBe("action action--primary");
    });

    it("should forward buttonRef to the button", () => {
      const ref = { current: null as HTMLButtonElement | null };
      renderComponent({ buttonRef: ref });
      expect(ref.current).toBe(screen.getByRole("button"));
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

    it("should have an empty polite live region without pending", () => {
      const { container } = renderComponent();
      const region = container.querySelector('[aria-live="polite"]');
      expect(region).toBeInTheDocument();
      expect(region).toBeEmptyDOMElement();
    });

    it("should not call onClick twice when it is not pending", async () => {
      renderComponent();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button"));
      await user.click(screen.getByRole("button"));
      expect(mockOnClick).toHaveBeenCalledTimes(2);
    });

    it("should not fail when clicked without onClick", async () => {
      render(
        <Action id="no-handler" variant="secondary">
          Cancelar
        </Action>
      );
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
    });
  });

  describe("variants (RN5)", () => {
    it.each(["primary", "secondary", "text", "dangerText", "danger"] as const)(
      "should put the class of %s",
      (variant) => {
        renderComponent({ variant });
        expect(screen.getByRole("button")).toHaveClass("action", `action--${variant}`);
      }
    );

    it.each(["primary", "secondary", "text", "dangerText", "danger"] as const)(
      "should have no accessibility violations with %s",
      async (variant) => {
        const { container } = renderComponent({ variant });
        expect(await axe(container)).toHaveNoViolations();
      }
    );
  });

  describe("icon", () => {
    it("should draw the icon hidden from screen readers, before the text", () => {
      renderComponent({ icon: Plus, children: "Agregar service" });
      const button = screen.getByRole("button", { name: "Agregar service" });
      const icon = button.querySelector("svg");
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(button.firstElementChild).toBe(icon);
      expect(button).toHaveTextContent(/^Agregar service$/);
    });

    it("should draw the icon with Icon at 20 px and the class action__icon", () => {
      renderComponent({ icon: Plus, children: "Agregar service" });
      const icon = screen.getByRole("button").querySelector("svg");
      expect(icon).toHaveClass("icon", "icon--control", "action__icon", "lucide-plus");
      expect(icon).toHaveAttribute("stroke-width", "2.1");
    });

    it("should not have action--icon-end with the icon at the start", () => {
      renderComponent({ icon: Plus, children: "Agregar service" });
      expect(screen.getByRole("button")).not.toHaveClass("action--icon-end");
    });

    it("should draw the icon after the text with iconPosition end", () => {
      renderComponent({ icon: ChevronRight, iconPosition: "end", children: "Siguiente" });
      const button = screen.getByRole("button", { name: "Siguiente" });
      const icon = button.querySelector("svg");
      expect(button.lastElementChild).toBe(icon);
      expect(button.firstChild).toHaveTextContent("Siguiente");
      expect(button).toHaveClass("action", "action--primary", "action--icon-end");
      expect(button).toHaveTextContent(/^Siguiente$/);
    });

    it("should not draw an icon without icon", () => {
      renderComponent();
      expect(screen.getByRole("button").querySelector("svg")).toBeNull();
    });

    it("should not have action--icon-end without icon", () => {
      renderComponent({ iconPosition: "end" });
      expect(screen.getByRole("button")).not.toHaveClass("action--icon-end");
    });

    it("should have no accessibility violations with an icon", async () => {
      const { container } = renderComponent({ icon: Plus, children: "Agregar vehículo" });
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("pending", () => {
    it.each(["primary", "secondary", "danger"] as const)(
      "should keep the class of %s while pending",
      (variant) => {
        renderComponent({ variant, pending: true, pendingLabel: "Guardando…" });
        expect(screen.getByRole("button").className).toBe(`action action--${variant}`);
      }
    );

    it("should show pendingLabel, have aria-disabled and ignore clicks", async () => {
      renderComponent({ pending: true, pendingLabel: "Guardando…" });
      const user = userEvent.setup();
      const button = screen.getByRole("button", { name: "Guardando…" });
      expect(button).toHaveAttribute("aria-disabled", "true");
      await user.click(button);
      expect(mockOnClick).not.toHaveBeenCalled();
    });

    it("should announce pendingLabel in the live region from the first render", () => {
      const { container, rerender } = renderComponent();
      const region = container.querySelector('[aria-live="polite"]');
      rerender(
        <Action
          id="test-action"
          variant="primary"
          onClick={mockOnClick}
          pending
          pendingLabel="Guardando…"
        >
          Guardar
        </Action>
      );
      expect(container.querySelector('[aria-live="polite"]')).toBe(region);
      expect(region).toHaveTextContent("Guardando…");
    });

    it("should not submit the form with a click nor with Enter in a field", async () => {
      const onSubmit = jest.fn((event: React.SyntheticEvent) => {
        event.preventDefault();
      });
      render(
        <form onSubmit={onSubmit}>
          <label htmlFor="field">Campo</label>
          <input id="field" />
          <Action id="submit" variant="primary" type="submit" pending pendingLabel="Guardando…">
            Guardar
          </Action>
        </form>
      );
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Guardando…" }));
      await user.type(screen.getByLabelText("Campo"), "a{Enter}");
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it("should have no accessibility violations while pending", async () => {
      const { container } = renderComponent({ pending: true, pendingLabel: "Guardando…" });
      expect(await axe(container)).toHaveNoViolations();
    });

    describe("with a short visible text (R7 of v10)", () => {
      const shortLabel = (
        <>
          <span aria-hidden="true">Preparando…</span>
          <span className="visually-hidden">Preparando libreta…</span>
        </>
      );

      it("should be named with the full text and show the short one", () => {
        renderComponent({ pending: true, pendingLabel: shortLabel });
        const button = screen.getByRole("button", { name: "Preparando libreta…" });
        expect(button).toHaveAttribute("aria-disabled", "true");
        expect(button.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^Preparando…$/);
      });

      it("should put both spans in the live region, outside the button", () => {
        const { container } = renderComponent({ pending: true, pendingLabel: shortLabel });
        const region = container.querySelector('[aria-live="polite"]');
        expect(region?.closest("button")).toBeNull();
        expect(region?.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^Preparando…$/);
        expect(region?.querySelector(".visually-hidden")).toHaveTextContent(
          /^Preparando libreta…$/
        );
      });

      it("should have no accessibility violations", async () => {
        const { container } = renderComponent({ pending: true, pendingLabel: shortLabel });
        expect(await axe(container)).toHaveNoViolations();
      });
    });
  });
});
