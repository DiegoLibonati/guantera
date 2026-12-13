import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useLocation, useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { NavigateFunction } from "react-router";

import VehicleMenu from "@/components/VehicleMenu/VehicleMenu";

import VehicleService from "@/services/vehicleService";

import { HOVER_QUERY } from "@/constants/vars";

import { setMediaQuery } from "@tests/__mocks__/matchMedia.mock";
import { renderWithProvider } from "@tests/__mocks__/render.mock";
import { apiOk, createMockMe } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const mockOnEditPlate = jest.fn();
const mockOnDeleteVehicle = jest.fn();

let probeNavigate: NavigateFunction | null = null;
let probeState: unknown = null;
let probePath: string | null = null;

const LocationProbe = (): null => {
  const location = useLocation();
  probeNavigate = useNavigate();
  probeState = location.state;
  probePath = location.pathname;
  return null;
};

const Screen = (): JSX.Element => (
  <>
    <VehicleMenu
      plate="AB 123 CD"
      onEditPlate={mockOnEditPlate}
      onDeleteVehicle={mockOnDeleteVehicle}
    />
    <p>Lugar vacío</p>
    <LocationProbe />
  </>
);

const renderMenu = (): RenderResult => {
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
  return renderWithProvider(<Screen />, ["/vehicles", "/vehicles/42"]);
};

const menuButton = (): HTMLElement =>
  screen.getByRole("button", { name: "Más acciones para AB 123 CD" });

const panel = (container: HTMLElement): HTMLElement => {
  const element = container.querySelector<HTMLElement>(".menu");
  if (!element) throw new Error("sin menú");
  return element;
};

const editItem = (): HTMLElement => screen.getByRole("menuitem", { name: "Corregir patente" });

const deleteItem = (): HTMLElement => screen.getByRole("menuitem", { name: "Eliminar vehículo" });

const openWithClick = async (): Promise<ReturnType<typeof userEvent.setup>> => {
  const user = userEvent.setup();
  await user.click(menuButton());
  await waitFor(() => {
    expect(editItem()).toHaveFocus();
  });
  return user;
};

const expectClosed = (container: HTMLElement): void => {
  expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  expect(panel(container)).toHaveAttribute("hidden");
  expect(panel(container)).toHaveAttribute("inert");
};

const goBack = async (): Promise<void> => {
  await act(async () => {
    await probeNavigate?.(-1);
  });
};

beforeEach(() => {
  probeNavigate = null;
  probeState = null;
  probePath = null;
});

describe("VehicleMenu", () => {
  describe("closed", () => {
    it("should be a menu button named with the plate, with the popup type and the list it controls", () => {
      const { container } = renderMenu();
      const button = menuButton();
      expect(button).toHaveAttribute("id", "vehicle-menu-button");
      expect(button).toHaveAttribute("type", "button");
      expect(button).toHaveAttribute("aria-haspopup", "menu");
      expect(button).toHaveAttribute("aria-controls", "vehicle-menu-list");
      expect(button).toHaveClass("action", "action--secondary", "icon-button");
      expectClosed(container);
    });

    it("should have only ellipsis, hidden from screen readers, without visible text", () => {
      renderMenu();
      const button = menuButton();
      expect(button.children).toHaveLength(1);
      const icon = button.firstElementChild;
      expect(icon).toHaveClass("icon", "icon--control", "lucide-ellipsis");
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(button.textContent).toBe("");
    });

    it("should not show the menu nor its options", () => {
      renderMenu();
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(screen.queryByRole("menuitem")).not.toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderMenu();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("open with a click (CA6)", () => {
    it("should expand and show Corregir patente, the line and Eliminar vehículo, in that order", async () => {
      const { container } = renderMenu();

      await openWithClick();

      expect(menuButton()).toHaveAttribute("aria-expanded", "true");
      expect(panel(container)).not.toHaveAttribute("hidden");
      expect(panel(container)).not.toHaveAttribute("inert");
      const menu = screen.getByRole("menu", { name: "Más acciones para AB 123 CD" });
      expect(menu).toHaveAttribute("id", "vehicle-menu-list");
      expect(menu).toHaveAttribute("aria-labelledby", "vehicle-menu-button");
      const children = Array.from(menu.children);
      expect(children.map((child) => child.getAttribute("role"))).toEqual([
        "none",
        "separator",
        "none",
      ]);
      expect(children[1]).toHaveClass("menu__separator");
      expect(screen.getAllByRole("menuitem")).toEqual([editItem(), deleteItem()]);
    });

    it.each([
      ["Corregir patente", "vehicle-menu-edit-plate", "lucide-pencil"],
      ["Eliminar vehículo", "vehicle-menu-delete", "lucide-trash-2"],
    ])("should draw %s as a button with its icon first", async (name, id, iconClass) => {
      renderMenu();
      await openWithClick();
      const item = screen.getByRole("menuitem", { name });
      expect(item.tagName).toBe("BUTTON");
      expect(item).toHaveAttribute("id", id);
      expect(item).toHaveAttribute("type", "button");
      expect(item).toHaveAttribute("tabindex", "-1");
      expect(item).toHaveClass("menu__item");
      const icon = item.firstElementChild;
      expect(icon).toHaveClass("icon", "icon--control", iconClass);
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(item).toHaveTextContent(new RegExp(`^${name}$`));
    });

    it("should paint only Eliminar vehículo in red (RN3)", async () => {
      renderMenu();
      await openWithClick();
      expect(deleteItem()).toHaveClass("menu__item--danger");
      expect(editItem()).not.toHaveClass("menu__item--danger");
    });

    it("should put the focus on Corregir patente", async () => {
      renderMenu();
      await openWithClick();
      expect(editItem()).toHaveFocus();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderMenu();
      await openWithClick();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("keyboard (RN3, CA10)", () => {
    it.each(["{Enter}", " "])(
      "should open with %p on the button and focus Corregir patente",
      async (key) => {
        renderMenu();
        const user = userEvent.setup();
        menuButton().focus();

        await user.keyboard(key);

        await waitFor(() => {
          expect(editItem()).toHaveFocus();
        });
        expect(menuButton()).toHaveAttribute("aria-expanded", "true");
      }
    );

    it("should move with the down arrow and come back from the last option", async () => {
      renderMenu();
      const user = await openWithClick();

      await user.keyboard("{ArrowDown}");
      expect(deleteItem()).toHaveFocus();

      await user.keyboard("{ArrowDown}");
      expect(editItem()).toHaveFocus();
    });

    it("should go from Corregir patente to Eliminar vehículo with the up arrow", async () => {
      renderMenu();
      const user = await openWithClick();

      await user.keyboard("{ArrowUp}");

      expect(deleteItem()).toHaveFocus();
    });

    it("should close with Escape and put the focus on the button", async () => {
      const { container } = renderMenu();
      const user = await openWithClick();

      await user.keyboard("{Escape}");

      expectClosed(container);
      expect(menuButton()).toHaveFocus();
      expect(mockOnEditPlate).not.toHaveBeenCalled();
      expect(mockOnDeleteVehicle).not.toHaveBeenCalled();
    });

    it.each([false, true])(
      "should close with Tab (shift %p) and let the key go on (CL7)",
      async (shiftKey) => {
        const { container } = renderMenu();
        await openWithClick();

        let notCancelled = false;
        act(() => {
          notCancelled = fireEvent.keyDown(editItem(), { key: "Tab", shiftKey });
        });

        expect(notCancelled).toBe(true);
        expectClosed(container);
        expect(menuButton()).toHaveFocus();
      }
    );
  });

  describe("with the mouse or a touch", () => {
    it("should close with another click on the button and keep the focus there (CL5)", async () => {
      const { container } = renderMenu();
      const user = await openWithClick();

      await user.click(menuButton());

      expectClosed(container);
      expect(menuButton()).toHaveFocus();
    });

    it("should not open when the mouse goes over the button", async () => {
      const { container } = renderMenu();
      const user = userEvent.setup();

      await user.hover(menuButton());

      expectClosed(container);
    });

    it("should close with a touch on an empty place and do nothing else (CA9)", async () => {
      const { container } = renderMenu();
      const user = await openWithClick();

      await user.click(screen.getByText("Lugar vacío"));

      await waitFor(() => {
        expectClosed(container);
      });
      expect(mockOnEditPlate).not.toHaveBeenCalled();
      expect(mockOnDeleteVehicle).not.toHaveBeenCalled();
    });

    it("should not stop a click outside while it is closed", () => {
      renderMenu();

      expect(fireEvent.click(screen.getByText("Lugar vacío"))).toBe(true);
    });
  });

  describe("history (CL6)", () => {
    it("should add a step when it opens", async () => {
      renderMenu();
      await openWithClick();
      await waitFor(() => {
        expect(probeState).toEqual({ confirm: true });
      });
    });

    it("should close with Back without leaving the screen, and not open again with another Back", async () => {
      const { container } = renderMenu();
      await openWithClick();
      await waitFor(() => {
        expect(probeState).toEqual({ confirm: true });
      });

      await goBack();

      await waitFor(() => {
        expectClosed(container);
      });
      expect(probePath).toBe("/vehicles/42");
      expect(probeState).toBeNull();

      await goBack();

      expect(probePath).toBe("/vehicles");
    });

    it("should take the step away when it closes with Escape", async () => {
      renderMenu();
      const user = await openWithClick();
      await waitFor(() => {
        expect(probeState).toEqual({ confirm: true });
      });

      await user.keyboard("{Escape}");

      await waitFor(() => {
        expect(probeState).toBeNull();
      });
      expect(probePath).toBe("/vehicles/42");
    });
  });

  describe("the options (R2)", () => {
    it("should close, focus the button and call onEditPlate once, after the step is gone", async () => {
      let stateWhenCalled: unknown = "not called";
      mockOnEditPlate.mockImplementation(() => {
        stateWhenCalled = probeState;
      });
      const { container } = renderMenu();
      const user = await openWithClick();
      await waitFor(() => {
        expect(probeState).toEqual({ confirm: true });
      });

      await user.click(editItem());

      await waitFor(() => {
        expect(mockOnEditPlate).toHaveBeenCalledTimes(1);
      });
      expect(stateWhenCalled).toBeNull();
      expectClosed(container);
      expect(menuButton()).toHaveFocus();
      expect(mockOnDeleteVehicle).not.toHaveBeenCalled();
    });

    it("should close, focus the button and call onDeleteVehicle with the button", async () => {
      let stateWhenCalled: unknown = "not called";
      mockOnDeleteVehicle.mockImplementation(() => {
        stateWhenCalled = probeState;
      });
      const { container } = renderMenu();
      const user = await openWithClick();
      await waitFor(() => {
        expect(probeState).toEqual({ confirm: true });
      });

      await user.click(deleteItem());

      await waitFor(() => {
        expect(mockOnDeleteVehicle).toHaveBeenCalledTimes(1);
      });
      expect(mockOnDeleteVehicle).toHaveBeenCalledWith(menuButton());
      expect(stateWhenCalled).toBeNull();
      expectClosed(container);
      expect(menuButton()).toHaveFocus();
      expect(mockOnEditPlate).not.toHaveBeenCalled();
    });

    it("should choose with Enter on Eliminar vehículo", async () => {
      renderMenu();
      const user = await openWithClick();

      await user.keyboard("{ArrowDown}");
      await user.keyboard("{Enter}");

      await waitFor(() => {
        expect(mockOnDeleteVehicle).toHaveBeenCalledTimes(1);
      });
      expect(menuButton()).toHaveFocus();
    });
  });

  describe("tooltip (CA13)", () => {
    const tooltip = (): Element | null => document.querySelector(".tooltip");

    const hideFocusRing = (): void => {
      const original = Element.prototype.matches;
      jest.spyOn(Element.prototype, "matches").mockImplementation(function matches(
        this: Element,
        selector: string
      ): boolean {
        if (selector === ":focus-visible") return false;
        return original.call(this, selector);
      });
    };

    const setupUser = (): ReturnType<typeof userEvent.setup> =>
      userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const wait = (milliseconds: number): void => {
      act(() => {
        jest.advanceTimersByTime(milliseconds);
      });
    };

    beforeEach(() => {
      jest.useFakeTimers();
      setMediaQuery(HOVER_QUERY, true);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should show Más acciones after 500 ms with the mouse over the button, and not before", async () => {
      renderMenu();
      const user = setupUser();

      await user.hover(menuButton());
      wait(499);
      expect(tooltip()).not.toBeInTheDocument();
      wait(1);

      expect(tooltip()).toHaveTextContent(/^Más acciones$/);
      expect(tooltip()).toHaveAttribute("aria-hidden", "true");
    });

    it("should not show it while the menu is open (CL6 of v7)", async () => {
      hideFocusRing();
      const { container } = renderMenu();
      const user = setupUser();
      await user.hover(menuButton());
      wait(500);
      expect(tooltip()).toBeInTheDocument();

      await user.click(menuButton());

      expect(menuButton()).toHaveAttribute("aria-expanded", "true");
      expect(tooltip()).not.toBeInTheDocument();
      await user.unhover(menuButton());
      await user.hover(menuButton());
      wait(1000);
      expect(tooltip()).not.toBeInTheDocument();
      expect(panel(container)).not.toHaveAttribute("hidden");
    });

    it("should keep the name with the plate while the tooltip is on screen", async () => {
      renderMenu();
      const user = setupUser();
      await user.hover(menuButton());
      wait(500);

      expect(tooltip()).toBeInTheDocument();
      expect(menuButton()).toHaveAttribute("aria-label", "Más acciones para AB 123 CD");
    });

    it("should never show it without any-hover", async () => {
      setMediaQuery(HOVER_QUERY, false);
      renderMenu();
      const user = setupUser();

      await user.hover(menuButton());
      wait(1000);

      expect(tooltip()).not.toBeInTheDocument();
    });

    it("should have no accessibility violations with the tooltip on screen", async () => {
      jest.useRealTimers();
      const { container } = renderMenu();
      const user = userEvent.setup();
      await user.tab();
      expect(tooltip()).toBeInTheDocument();

      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("side and shift (R3, CL1, CA14)", () => {
    const MENU_WIDTH = 240;
    const MENU_HEIGHT = 108;
    const OFFSET = 4;
    let anchorRect = { top: 300, right: 374, bottom: 348, left: 326 };

    const rectOf = (rect: Partial<DOMRect>): DOMRect =>
      ({ top: 0, right: 0, bottom: 0, left: 0, width: 0, height: 0, ...rect }) as DOMRect;

    beforeEach(() => {
      anchorRect = { top: 300, right: 374, bottom: 348, left: 326 };
      jest.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(390);
      jest.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(844);
      jest
        .spyOn(Element.prototype, "getBoundingClientRect")
        .mockImplementation(function getBoundingClientRect(this: Element): DOMRect {
          if (this.id === "vehicle-menu-button") return rectOf(anchorRect);
          if (this.classList.contains("menu")) {
            const top = anchorRect.bottom + OFFSET;
            return rectOf({
              top,
              bottom: top + MENU_HEIGHT,
              right: anchorRect.right,
              left: anchorRect.right - MENU_WIDTH,
              width: MENU_WIDTH,
              height: MENU_HEIGHT,
            });
          }
          return rectOf({});
        });
    });

    it("should open below, without a shift, in the middle of the screen", async () => {
      const { container } = renderMenu();
      await openWithClick();
      expect(panel(container)).not.toHaveClass("menu--above");
      expect(panel(container).style.translate).toBe("");
    });

    it("should open above near the bottom edge, and below again far from it", async () => {
      anchorRect = { top: 760, right: 374, bottom: 808, left: 326 };
      const { container } = renderMenu();
      const user = await openWithClick();
      expect(panel(container)).toHaveClass("menu--above");

      await user.keyboard("{Escape}");
      expectClosed(container);
      anchorRect = { top: 300, right: 374, bottom: 348, left: 326 };
      await user.click(menuButton());
      await waitFor(() => {
        expect(editItem()).toHaveFocus();
      });

      expect(panel(container)).not.toHaveClass("menu--above");
    });

    it("should move right in px when it goes out by the left edge", async () => {
      anchorRect = { top: 300, right: 200, bottom: 348, left: 152 };
      const { container } = renderMenu();
      await openWithClick();
      expect(panel(container).style.translate).toBe("56px");
      expect(panel(container)).not.toHaveClass("menu--above");
    });
  });
});
