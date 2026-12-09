import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useRef } from "react";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

import Tooltip from "@/components/Tooltip/Tooltip";

import { HOVER_QUERY } from "@/constants/vars";

import { setMediaQuery } from "@tests/__mocks__/matchMedia.mock";

const LABEL = "Editar service del 15/03/2026 a 45.000 km";

interface HarnessProps {
  label?: string;
  disabled?: boolean;
}

const Harness = ({ label = LABEL, disabled = false }: HarnessProps): JSX.Element => {
  const anchorRef = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={anchorRef} type="button" aria-label={label}>
        <svg aria-hidden="true" />
      </button>
      <Tooltip anchorRef={anchorRef} label={label} disabled={disabled} />
      <button type="button">Otro botón</button>
    </>
  );
};

const renderComponent = (props: HarnessProps = {}): RenderResult => render(<Harness {...props} />);

const getAnchor = (): HTMLElement => screen.getByRole("button", { name: LABEL });

const queryTooltip = (): HTMLElement | null => document.querySelector<HTMLElement>(".tooltip");

const getTooltip = (): HTMLElement => {
  const tooltip = queryTooltip();
  if (!tooltip) throw new Error("No tooltip");
  return tooltip;
};

const advance = (ms: number): void => {
  act(() => {
    jest.advanceTimersByTime(ms);
  });
};

const hideFocusRing = (): jest.SpyInstance => {
  const original = Element.prototype.matches;
  return jest.spyOn(Element.prototype, "matches").mockImplementation(function matches(
    this: Element,
    selector: string
  ): boolean {
    if (selector === ":focus-visible") return false;
    return original.call(this, selector);
  });
};

const pointerEvent = (type: string, relatedTarget: Element | null): MouseEvent => {
  const event = new MouseEvent(type, {
    bubbles: type === "pointerover" || type === "pointerout",
    relatedTarget,
  });
  Object.defineProperty(event, "pointerType", { value: "mouse" });
  return event;
};

const movePointer = (from: Element, to: Element): void => {
  fireEvent(from, pointerEvent("pointerout", to));
  fireEvent(from, pointerEvent("pointerleave", to));
  fireEvent(to, pointerEvent("pointerover", from));
  fireEvent(to, pointerEvent("pointerenter", from));
};

const setupUser = (): UserEvent => userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

describe("Tooltip", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    setMediaQuery(HOVER_QUERY, true);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("with the mouse", () => {
    it("should appear after 500 ms over the button, in the top layer and hidden", async () => {
      renderComponent();
      const user = setupUser();

      await user.hover(getAnchor());
      advance(499);
      expect(queryTooltip()).toBeNull();
      advance(1);

      const tooltip = getTooltip();
      expect(tooltip).toHaveTextContent(LABEL);
      expect(tooltip).toHaveAttribute("popover", "manual");
      expect(tooltip).toHaveAttribute("aria-hidden", "true");
      expect(tooltip).toHaveAttribute("data-popover-open");
      expect(tooltip.className).toMatch(/^tooltip tooltip--(below|above)$/);
    });

    it("should not appear when the mouse leaves before 500 ms", async () => {
      renderComponent();
      const user = setupUser();

      await user.hover(getAnchor());
      advance(300);
      await user.unhover(getAnchor());
      advance(1_000);

      expect(queryTooltip()).toBeNull();
    });

    it("should go away when the mouse leaves the button", async () => {
      renderComponent();
      const user = setupUser();
      await user.hover(getAnchor());
      advance(500);

      await user.unhover(getAnchor());

      expect(queryTooltip()).toBeNull();
    });

    it("should stay while the mouse goes from the button to the tooltip and back (CL8)", async () => {
      renderComponent();
      const user = setupUser();
      await user.hover(getAnchor());
      advance(500);
      const tooltip = getTooltip();

      movePointer(getAnchor(), tooltip);
      advance(1_000);
      expect(getTooltip()).toBe(tooltip);
      movePointer(tooltip, getAnchor());
      advance(1_000);

      expect(getTooltip()).toBe(tooltip);
    });

    it("should go away when the mouse leaves the tooltip for another place (CL8)", async () => {
      renderComponent();
      const user = setupUser();
      await user.hover(getAnchor());
      advance(500);
      movePointer(getAnchor(), getTooltip());

      movePointer(getTooltip(), screen.getByRole("button", { name: "Otro botón" }));

      expect(queryTooltip()).toBeNull();
    });
  });

  describe("without a mouse", () => {
    it("should not appear with a touch, also on a tablet with a mouse (CL3)", async () => {
      hideFocusRing();
      renderComponent();
      const user = setupUser();

      await user.pointer({ keys: "[TouchA]", target: getAnchor() });
      advance(1_000);

      expect(queryTooltip()).toBeNull();
    });

    it("should never appear without any-hover, neither with the mouse nor with the focus", async () => {
      setMediaQuery(HOVER_QUERY, false);
      renderComponent();
      const user = setupUser();

      await user.hover(getAnchor());
      advance(1_000);
      expect(queryTooltip()).toBeNull();
      await user.tab();

      expect(getAnchor()).toHaveFocus();
      expect(queryTooltip()).toBeNull();
    });
  });

  describe("with the keyboard", () => {
    it("should appear right away with a visible focus (CL10)", async () => {
      renderComponent();
      const user = setupUser();

      await user.tab();

      expect(getAnchor()).toHaveFocus();
      expect(getTooltip()).toHaveTextContent(LABEL);
    });

    it("should not appear with a focus without the focus ring (CL10)", () => {
      hideFocusRing();
      renderComponent();

      act(() => {
        getAnchor().focus();
      });
      advance(1_000);

      expect(queryTooltip()).toBeNull();
    });

    it("should go away when the button loses the focus", async () => {
      renderComponent();
      const user = setupUser();
      await user.tab();

      await user.tab();

      expect(screen.getByRole("button", { name: "Otro botón" })).toHaveFocus();
      expect(queryTooltip()).toBeNull();
    });
  });

  describe("dismissing it", () => {
    it("should close with Escape without preventing the default of the keydown (CL7)", async () => {
      const prevented: boolean[] = [];
      const listener = (event: KeyboardEvent): void => {
        if (event.key === "Escape") prevented.push(event.defaultPrevented);
      };
      window.addEventListener("keydown", listener);
      renderComponent();
      const user = setupUser();
      await user.tab();

      await user.keyboard("{Escape}");

      window.removeEventListener("keydown", listener);
      expect(queryTooltip()).toBeNull();
      expect(prevented).toEqual([false]);
    });

    it("should close when the button is pressed and not come back with the mouse until it leaves and enters again", async () => {
      hideFocusRing();
      renderComponent();
      const user = setupUser();
      await user.hover(getAnchor());
      advance(500);

      await user.pointer({ keys: "[MouseLeft]", target: getAnchor() });
      expect(queryTooltip()).toBeNull();
      advance(1_000);
      expect(queryTooltip()).toBeNull();
      await user.unhover(getAnchor());
      await user.hover(getAnchor());
      advance(500);

      expect(getTooltip()).toHaveTextContent(LABEL);
    });

    it("should open again with the focus of the keyboard after being pressed", async () => {
      const focusRing = hideFocusRing();
      renderComponent();
      const user = setupUser();
      await user.hover(getAnchor());
      advance(500);
      await user.click(getAnchor());
      expect(queryTooltip()).toBeNull();

      focusRing.mockRestore();
      act(() => {
        getAnchor().blur();
        getAnchor().focus();
      });

      expect(getTooltip()).toHaveTextContent(LABEL);
    });
  });

  describe("disabled (CL6)", () => {
    it("should close when disabled becomes true", async () => {
      const { rerender } = renderComponent();
      const user = setupUser();
      await user.tab();
      expect(getTooltip()).toBeInTheDocument();

      rerender(<Harness disabled />);

      expect(queryTooltip()).toBeNull();
    });

    it("should not appear while disabled", async () => {
      renderComponent({ disabled: true });
      const user = setupUser();

      await user.hover(getAnchor());
      advance(1_000);
      expect(queryTooltip()).toBeNull();
      await user.tab();

      expect(queryTooltip()).toBeNull();
    });
  });

  it("should show the new label without closing when the label changes", async () => {
    const { rerender } = renderComponent({ label: "Mostrar contraseña" });
    const user = setupUser();
    await user.tab();
    const tooltip = getTooltip();
    expect(tooltip).toHaveTextContent("Mostrar contraseña");

    rerender(<Harness label="Ocultar contraseña" />);

    expect(getTooltip()).toBe(tooltip);
    expect(tooltip).toHaveTextContent("Ocultar contraseña");
  });

  describe("position", () => {
    let anchorRect: Partial<DOMRect> = {};

    const rectOf = (rect: Partial<DOMRect>): DOMRect =>
      ({ top: 0, right: 0, bottom: 0, left: 0, width: 0, height: 0, ...rect }) as DOMRect;

    beforeEach(() => {
      anchorRect = {};
      jest.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1280);
      jest.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(800);
      jest
        .spyOn(Element.prototype, "getBoundingClientRect")
        .mockImplementation(function getBoundingClientRect(this: Element): DOMRect {
          if (this.classList.contains("tooltip")) {
            return rectOf({ right: 120, bottom: 32, width: 120, height: 32 });
          }
          if (this.getAttribute("aria-label") === LABEL) return rectOf(anchorRect);
          return rectOf({});
        });
    });

    it("should write top and left when it opens", async () => {
      anchorRect = { top: 300, right: 644, bottom: 344, left: 600 };
      renderComponent();
      const user = setupUser();

      await user.tab();

      expect(getTooltip().style.top).toBe("344px");
      expect(getTooltip().style.left).toBe("562px");
      expect(getTooltip()).toHaveClass("tooltip--below");
    });

    it("should go above at the bottom of the screen (CA13)", async () => {
      anchorRect = { top: 740, right: 644, bottom: 784, left: 600 };
      renderComponent();
      const user = setupUser();

      await user.tab();

      expect(getTooltip().style.top).toBe("708px");
      expect(getTooltip()).toHaveClass("tooltip--above");
    });

    it("should place it again with resize and with scroll", async () => {
      anchorRect = { top: 300, right: 644, bottom: 344, left: 600 };
      renderComponent();
      const user = setupUser();
      await user.tab();

      anchorRect = { top: 100, right: 344, bottom: 144, left: 300 };
      fireEvent(window, new Event("resize"));
      expect(getTooltip().style.top).toBe("144px");
      expect(getTooltip().style.left).toBe("262px");
      anchorRect = { top: 740, right: 1272, bottom: 784, left: 1228 };
      fireEvent.scroll(document.body);

      expect(getTooltip().style.top).toBe("708px");
      expect(getTooltip().style.left).toBe("1152px");
      expect(getTooltip()).toHaveClass("tooltip--above");
    });

    it("should stay 8 px from the right edge with the root letter at 16 px (R4)", async () => {
      anchorRect = { top: 300, right: 1280, bottom: 344, left: 1236 };
      renderComponent();
      const user = setupUser();

      await user.tab();

      expect(getTooltip().style.left).toBe("1152px");
    });

    it("should stay 10 px from the right edge with the root letter at 20 px (FR-003, R4)", async () => {
      document.documentElement.style.fontSize = "20px";
      anchorRect = { top: 300, right: 1280, bottom: 344, left: 1236 };
      renderComponent();
      const user = setupUser();

      await user.tab();

      expect(getTooltip().style.left).toBe("1150px");
    });
  });

  it("should leave no listeners on document and window when it unmounts open", async () => {
    const documentAdd = jest.spyOn(document, "addEventListener");
    const documentRemove = jest.spyOn(document, "removeEventListener");
    const windowAdd = jest.spyOn(window, "addEventListener");
    const windowRemove = jest.spyOn(window, "removeEventListener");
    const { unmount } = renderComponent();
    const user = setupUser();
    await user.tab();
    const watched = ["keydown", "resize", "scroll"];
    const added = [...documentAdd.mock.calls, ...windowAdd.mock.calls].filter(([type]) =>
      watched.includes(type)
    );
    expect(added.map(([type]) => type).sort()).toEqual(["keydown", "resize", "scroll"]);

    unmount();

    const removed = [...documentRemove.mock.calls, ...windowRemove.mock.calls];
    added.forEach(([type, listener]) => {
      expect(removed).toContainEqual(expect.arrayContaining([type, listener]));
    });
  });

  it("should leave no timers when it unmounts while waiting for the mouse", async () => {
    const { unmount } = renderComponent();
    const user = setupUser();
    await user.hover(getAnchor());
    expect(jest.getTimerCount()).toBeGreaterThan(0);

    unmount();

    expect(jest.getTimerCount()).toBe(0);
  });

  it("should not change the name of the button nor announce the tooltip", async () => {
    const { container } = renderComponent();
    const user = setupUser();
    await user.tab();

    expect(getTooltip()).toBeInTheDocument();
    expect(getAnchor()).toHaveAccessibleName(LABEL);
    expect(screen.queryByText(LABEL)?.closest("[aria-hidden='true']")).not.toBeNull();
    jest.useRealTimers();
    expect(await axe(container)).toHaveNoViolations();
  });
});
