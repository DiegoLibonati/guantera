import { fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { useRef } from "react";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";

import Window from "@/components/Window/Window";

const mockOnClose = jest.fn();

interface HarnessProps {
  open?: boolean;
  returnFocusIds?: string[];
}

const Harness = ({ open = true, returnFocusIds = ["add-record"] }: HarnessProps): JSX.Element => {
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

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent();
    expect(await axe(container)).toHaveNoViolations();
  });
});
