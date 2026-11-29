import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ConfirmDialogProps } from "@/types/props";

import ConfirmDialog from "@/components/ConfirmDialog/ConfirmDialog";

const mockOnConfirm = jest.fn();
const mockOnCancel = jest.fn();

const question = "¿Eliminar el service del 15/03/2026 a 45.000 km? No se puede deshacer.";

const buildProps = (props: Partial<ConfirmDialogProps> = {}): ConfirmDialogProps => ({
  id: "test-dialog",
  open: true,
  question,
  onConfirm: mockOnConfirm,
  onCancel: mockOnCancel,
  ...props,
});

const renderComponent = (props: Partial<ConfirmDialogProps> = {}): RenderResult => {
  return render(<ConfirmDialog {...buildProps(props)} />);
};

const getDialog = (container: HTMLElement): HTMLDialogElement => {
  const dialog = container.querySelector("dialog");
  if (!dialog) throw new Error("sin dialog");
  return dialog;
};

describe("ConfirmDialog", () => {
  describe("closed", () => {
    it("should not have the open attribute", () => {
      const { container } = renderComponent({ open: false });
      expect(getDialog(container)).not.toHaveAttribute("open");
    });
  });

  describe("open", () => {
    it("should call showModal and have the open attribute", () => {
      const spy = jest.spyOn(HTMLDialogElement.prototype, "showModal");
      const { container } = renderComponent();
      expect(spy).toHaveBeenCalledTimes(1);
      expect(getDialog(container)).toHaveAttribute("open");
    });

    it("should show the question and label the dialog with it", () => {
      renderComponent();
      const dialog = screen.getByRole("dialog");
      const paragraph = screen.getByText(question);
      expect(paragraph.tagName).toBe("P");
      expect(dialog).toHaveAttribute("aria-labelledby", paragraph.id);
      expect(dialog).toHaveAccessibleName(question);
    });

    it("should have Eliminar and Cancelar, in that order", () => {
      renderComponent();
      const names = screen.getAllByRole("button").map((button) => button.textContent);
      expect(names).toEqual(["Eliminar", "Cancelar"]);
    });

    it("should focus Cancelar", () => {
      renderComponent();
      expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderComponent();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("behavior", () => {
    it("should call onConfirm when Eliminar is clicked", async () => {
      renderComponent();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar" }));
      expect(mockOnConfirm).toHaveBeenCalledTimes(1);
      expect(mockOnCancel).not.toHaveBeenCalled();
    });

    it("should call onCancel when Cancelar is clicked", async () => {
      renderComponent();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(mockOnCancel).toHaveBeenCalledTimes(1);
      expect(mockOnConfirm).not.toHaveBeenCalled();
    });

    it("should call onCancel on the cancel event (Esc)", () => {
      const { container } = renderComponent();
      const event = new Event("cancel", { cancelable: true });
      fireEvent(getDialog(container), event);
      expect(mockOnCancel).toHaveBeenCalledTimes(1);
      expect(event.defaultPrevented).toBe(true);
    });

    it("should call close when open changes to false", () => {
      const spy = jest.spyOn(HTMLDialogElement.prototype, "close");
      const view = renderComponent();
      view.rerender(<ConfirmDialog {...buildProps({ open: false })} />);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(getDialog(view.container)).not.toHaveAttribute("open");
    });
  });

  describe("pending", () => {
    it("should show Eliminando… with aria-disabled and ignore confirm, cancel and Esc", async () => {
      const { container } = renderComponent({ pending: true });
      const user = userEvent.setup();
      const confirm = screen.getByRole("button", { name: "Eliminando…" });
      expect(confirm).toHaveAttribute("aria-disabled", "true");
      await user.click(confirm);
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      fireEvent(getDialog(container), new Event("cancel", { cancelable: true }));
      expect(mockOnConfirm).not.toHaveBeenCalled();
      expect(mockOnCancel).not.toHaveBeenCalled();
    });

    it("should have no accessibility violations while pending", async () => {
      const { container } = renderComponent({ pending: true });
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
