import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { MenuProps } from "@/types/props";

import Menu from "@/components/Menu/Menu";

const mockOnKeyDown = jest.fn();

const renderMenu = (props: Partial<MenuProps> = {}): RenderResult => {
  const defaultProps: MenuProps = {
    listId: "test-menu-list",
    labelledBy: "test-menu-label",
    open: true,
    panelRef: createRef<HTMLDivElement>(),
    header: (
      <p id="test-menu-label" className="test-menu__label">
        Opciones de prueba
      </p>
    ),
    onKeyDown: mockOnKeyDown,
    children: (
      <>
        <li role="none">
          <button type="button" role="menuitem" tabIndex={-1} className="menu__item">
            Primera
          </button>
        </li>
        <li role="separator" className="menu__separator" />
        <li role="none">
          <button type="button" role="menuitem" tabIndex={-1} className="menu__item">
            Segunda
          </button>
        </li>
      </>
    ),
    ...props,
  };
  return render(<Menu {...defaultProps} />);
};

const getPanel = (container: HTMLElement): HTMLElement => {
  const panel = container.querySelector<HTMLElement>(".menu");
  if (!panel) throw new Error("The menu panel is not rendered");
  return panel;
};

describe("Menu", () => {
  describe("closed", () => {
    it("should hide the panel and make it inert", () => {
      const { container } = renderMenu({ open: false });
      const panel = getPanel(container);
      expect(panel).toHaveAttribute("hidden");
      expect(panel).toHaveAttribute("inert");
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderMenu({ open: false });
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("open", () => {
    it("should show the panel without hidden nor inert", () => {
      const { container } = renderMenu();
      const panel = getPanel(container);
      expect(panel).not.toHaveAttribute("hidden");
      expect(panel).not.toHaveAttribute("inert");
    });

    it("should render the list as a menu named by labelledBy", () => {
      renderMenu();
      const menu = screen.getByRole("menu", { name: "Opciones de prueba" });
      expect(menu).toHaveAttribute("id", "test-menu-list");
      expect(menu).toHaveAttribute("aria-labelledby", "test-menu-label");
      expect(menu).toHaveClass("menu__list");
    });

    it("should keep the options and the separator, which is not an option", () => {
      renderMenu();
      expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
        "Primera",
        "Segunda",
      ]);
      expect(screen.getByRole("separator")).toHaveClass("menu__separator");
    });

    it("should put the header before the list", () => {
      renderMenu();
      const header = screen.getByText("Opciones de prueba");
      const menu = screen.getByRole("menu");
      expect(header.compareDocumentPosition(menu) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("should render without a header", () => {
      const { container } = renderMenu({ header: undefined, labelledBy: "outside-label" });
      expect(getPanel(container).firstElementChild).toBe(container.querySelector("ul"));
    });

    it("should add the className to the panel", () => {
      const { container } = renderMenu({ className: "account-menu__panel" });
      expect(getPanel(container)).toHaveClass("menu", "account-menu__panel");
    });

    it("should give the panel to panelRef", () => {
      const panelRef = createRef<HTMLDivElement>();
      const { container } = renderMenu({ panelRef });
      expect(panelRef.current).toBe(getPanel(container));
    });

    it("should pass the keys of the list to onKeyDown", async () => {
      renderMenu();
      const user = userEvent.setup();
      screen.getAllByRole("menuitem")[0]?.focus();
      await user.keyboard("{ArrowDown}");
      expect(mockOnKeyDown).toHaveBeenCalledTimes(1);
      expect(mockOnKeyDown.mock.calls[0]?.[0]).toMatchObject({ key: "ArrowDown" });
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderMenu();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("side and shift (R3 of v10)", () => {
    it.each([undefined, "below"] as const)("should open below with side %s", (side) => {
      const { container } = renderMenu({ side });
      expect(getPanel(container)).not.toHaveClass("menu--above");
    });

    it("should open above with side above", () => {
      const { container } = renderMenu({ side: "above" });
      expect(getPanel(container)).toHaveClass("menu", "menu--above");
    });

    it("should move sideways with the shift in px", () => {
      const { container } = renderMenu({ shift: 12 });
      expect(getPanel(container).style.translate).toBe("12px");
    });

    it.each([undefined, 0])("should not move sideways with shift %s", (shift) => {
      const { container } = renderMenu({ shift });
      expect(getPanel(container).style.translate).toBe("");
    });
  });
});
