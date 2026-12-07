import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useRef } from "react";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";

import Window from "@/components/Window/Window";

import { HOVER_QUERY } from "@/constants/vars";

import { setMediaQuery } from "@tests/__mocks__/matchMedia.mock";

const mockOnClose = jest.fn();

interface HarnessProps {
  open?: boolean;
  returnFocusIds?: string[];
  pending?: boolean;
}

const Harness = ({
  open = true,
  returnFocusIds = ["add-record"],
  pending,
}: HarnessProps): JSX.Element => {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <h1 tabIndex={-1}>AB 123 CD</h1>
      <button type="button" id="add-record">
        Agregar service
      </button>
      {open ? (
        <Window
          title="Agregar service"
          initialFocusRef={inputRef}
          returnFocusIds={returnFocusIds}
          onClose={mockOnClose}
          pending={pending}
        >
          <label htmlFor="date">Fecha</label>
          <input id="date" ref={inputRef} />
        </Window>
      ) : null}
    </>
  );
};

const renderComponent = (props: HarnessProps = {}): RenderResult => render(<Harness {...props} />);

const getDialog = (): HTMLDialogElement => screen.getByRole<HTMLDialogElement>("dialog");

describe("Window", () => {
  it("should open the dialog with showModal when it mounts", () => {
    const spy = jest.spyOn(HTMLDialogElement.prototype, "showModal");
    renderComponent();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(getDialog()).toHaveAttribute("open");
  });

  it("should label the dialog with the h2 of the title (FR-005)", () => {
    renderComponent();
    const title = screen.getByRole("heading", { level: 2, name: "Agregar service" });
    expect(getDialog()).toHaveAttribute("aria-labelledby", title.id);
    expect(getDialog()).toHaveAccessibleName("Agregar service");
  });

  it("should put the focus on initialFocusRef", () => {
    renderComponent();
    expect(screen.getByLabelText("Fecha")).toHaveFocus();
  });

  it("should cancel the cancel event of Escape and call onClose", () => {
    renderComponent();
    const event = new Event("cancel", { cancelable: true });
    fireEvent(getDialog(), event);
    expect(event.defaultPrevented).toBe(true);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it("should not close with a click on the backdrop (CL21)", () => {
    renderComponent();
    fireEvent.click(getDialog());
    expect(mockOnClose).not.toHaveBeenCalled();
    expect(getDialog()).toHaveAttribute("open");
  });

  it("should give the focus back to the first id of returnFocusIds when it unmounts", () => {
    const { rerender } = renderComponent();
    rerender(<Harness open={false} />);
    expect(screen.getByRole("button", { name: "Agregar service" })).toHaveFocus();
  });

  it("should skip the ids that are not in the document", () => {
    const { rerender } = renderComponent({ returnFocusIds: ["empty-add-record", "add-record"] });
    rerender(<Harness open={false} returnFocusIds={["empty-add-record", "add-record"]} />);
    expect(screen.getByRole("button", { name: "Agregar service" })).toHaveFocus();
  });

  it("should give the focus to the h1 of the screen without any of the ids", () => {
    const { rerender } = renderComponent({ returnFocusIds: ["service-record-5-edit"] });
    rerender(<Harness open={false} returnFocusIds={["service-record-5-edit"]} />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  });

  describe("the X (CA13, R7)", () => {
    const getClose = (): HTMLElement => screen.getByRole("button", { name: "Cerrar" });

    it("should put the h2 and then the X in the header, before the children", () => {
      const { container } = renderComponent();
      const header = container.querySelector(".window__header");
      const close = getClose();
      expect(header?.firstElementChild).toBe(
        screen.getByRole("heading", { level: 2, name: "Agregar service" })
      );
      expect(header?.lastElementChild).toBe(close);
      expect(close).toHaveAttribute("id", "window-close");
      expect(close).toHaveClass("action", "action--text", "icon-button", "window__close");
      expect(close.querySelector("svg.lucide-x")).toHaveAttribute("aria-hidden", "true");
      expect(
        close.compareDocumentPosition(screen.getByLabelText("Fecha")) &
          Node.DOCUMENT_POSITION_FOLLOWING
      ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });

    it("should reach the X with Shift+Tab from the first field (escenario 10)", async () => {
      renderComponent();
      const user = userEvent.setup();
      expect(screen.getByLabelText("Fecha")).toHaveFocus();
      await user.tab({ shift: true });
      expect(getClose()).toHaveFocus();
    });

    it("should call onClose once with a click on the X", async () => {
      renderComponent();
      const user = userEvent.setup();
      await user.click(getClose());
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    });

    it("should do nothing with the X nor Escape while pending, and close again after it (CL2)", async () => {
      const { rerender } = renderComponent({ pending: true });
      const user = userEvent.setup();
      expect(getClose()).toHaveAttribute("aria-disabled", "true");

      await user.click(getClose());
      const event = new Event("cancel", { cancelable: true });
      fireEvent(getDialog(), event);

      expect(event.defaultPrevented).toBe(true);
      expect(mockOnClose).not.toHaveBeenCalled();
      rerender(<Harness pending={false} />);
      expect(getClose()).not.toHaveAttribute("aria-disabled");
      await user.click(getClose());
      fireEvent(getDialog(), new Event("cancel", { cancelable: true }));
      expect(mockOnClose).toHaveBeenCalledTimes(2);
    });

    it("should show Cerrar in a tooltip with the focus of the keyboard", async () => {
      setMediaQuery(HOVER_QUERY, true);
      renderComponent();
      const user = userEvent.setup();
      await user.tab({ shift: true });
      expect(getClose()).toHaveFocus();
      expect(document.querySelector(".tooltip")).toHaveTextContent(/^Cerrar$/);
    });

    it("should have no accessibility violations while pending", async () => {
      const { container } = renderComponent({ pending: true });
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent();
    expect(await axe(container)).toHaveNoViolations();
  });
});
