import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useEffect, useState } from "react";
import { MemoryRouter, useLocation, useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { Location, NavigateFunction } from "react-router";
import type { ConfirmDialogProps } from "@/types/props";

import ConfirmDialog from "@/components/ConfirmDialog/ConfirmDialog";

const mockOnConfirm = jest.fn();
const mockOnCancel = jest.fn();

const router: { location: Location | null; navigate: NavigateFunction | null } = {
  location: null,
  navigate: null,
};

type HarnessProps = Partial<Omit<ConfirmDialogProps, "open" | "onCancel">>;

const Harness = (props: HarnessProps): JSX.Element => {
  const [open, setOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    router.location = location;
    router.navigate = navigate;
  }, [location, navigate]);
  return (
    <ConfirmDialog
      id="delete-record-dialog"
      open={open}
      title="¿Eliminar este service?"
      text="15/03/2026 · 45.000 km. No se puede deshacer."
      confirmLabel="Eliminar"
      onConfirm={mockOnConfirm}
      onCancel={() => {
        mockOnCancel();
        setOpen(false);
      }}
      {...props}
    />
  );
};

const renderComponent = (props: HarnessProps = {}): RenderResult =>
  render(
    <MemoryRouter initialEntries={["/vehicles", "/vehicles/42"]} initialIndex={1}>
      <Harness {...props} />
    </MemoryRouter>
  );

const waitForEntry = async (): Promise<void> => {
  await waitFor(() => {
    expect(router.location?.state).toEqual({ confirm: true });
  });
};

const getDialog = (): HTMLDialogElement => {
  const dialog = document.querySelector("dialog");
  if (!dialog) throw new Error("sin dialog");
  return dialog;
};

describe("ConfirmDialog", () => {
  afterEach(() => {
    router.location = null;
    router.navigate = null;
  });

  it("should open as a modal dialog labeled by its h2 title", async () => {
    renderComponent();
    await waitForEntry();
    const title = screen.getByRole("heading", { level: 2, name: "¿Eliminar este service?" });
    expect(getDialog()).toHaveAttribute("open");
    expect(getDialog()).toHaveAttribute("aria-labelledby", title.id);
    expect(screen.getByText("15/03/2026 · 45.000 km. No se puede deshacer.")).toBeInTheDocument();
  });

  it("should draw triangle-alert at 32 px above the title, in the header with the text (CA20)", async () => {
    renderComponent();
    await waitForEntry();
    const header = getDialog().querySelector(".confirm-dialog__header");
    const icon = header?.firstElementChild;
    expect(icon?.tagName.toLowerCase()).toBe("svg");
    expect(icon).toHaveClass("icon", "icon--state", "lucide-triangle-alert");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon?.nextElementSibling).toBe(
      screen.getByRole("heading", { level: 2, name: "¿Eliminar este service?" })
    );
    expect(header).toContainElement(
      screen.getByText("15/03/2026 · 45.000 km. No se puede deshacer.")
    );
  });

  it("should not have a Cerrar button nor the X of the windows", async () => {
    renderComponent();
    await waitForEntry();
    expect(screen.queryByRole("button", { name: "Cerrar" })).not.toBeInTheDocument();
    expect(document.getElementById("window-close")).toBeNull();
  });

  it("should not draw an icon in Cancelar nor in the red button (RN2)", async () => {
    renderComponent();
    await waitForEntry();
    expect(screen.getByRole("button", { name: "Eliminar" }).querySelector("svg")).toBeNull();
    expect(screen.getByRole("button", { name: "Cancelar" }).querySelector("svg")).toBeNull();
  });

  it("should have the action as danger and Cancelar as secondary (RN8)", async () => {
    renderComponent();
    await waitForEntry();
    expect(screen.getByRole("button", { name: "Eliminar" })).toHaveClass("action--danger");
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveClass("action--secondary");
  });

  it("should start with the focus on Cancelar", async () => {
    renderComponent();
    await waitForEntry();
    expect(screen.getByRole("button", { name: "Cancelar" })).toHaveFocus();
  });

  it("should call onCancel and not onConfirm with Cancelar, taking its entry out", async () => {
    renderComponent();
    await waitForEntry();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await waitFor(() => {
      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });
    expect(mockOnConfirm).not.toHaveBeenCalled();
    expect(router.location?.state).toBeNull();
    expect(router.location?.pathname).toBe("/vehicles/42");
  });

  it("should call onCancel and not onConfirm with Escape", async () => {
    renderComponent();
    await waitForEntry();
    const event = new Event("cancel", { cancelable: true });
    fireEvent(getDialog(), event);
    expect(event.defaultPrevented).toBe(true);
    await waitFor(() => {
      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });
    expect(mockOnConfirm).not.toHaveBeenCalled();
    expect(router.location?.pathname).toBe("/vehicles/42");
  });

  it("should call onCancel and not onConfirm with Atrás, staying on the screen (CL28)", async () => {
    renderComponent();
    await waitForEntry();
    await act(async () => {
      await router.navigate?.(-1);
    });
    expect(mockOnCancel).toHaveBeenCalledTimes(1);
    expect(mockOnConfirm).not.toHaveBeenCalled();
    expect(router.location?.pathname).toBe("/vehicles/42");
  });

  it("should call onConfirm with the release of its history entry", async () => {
    renderComponent();
    await waitForEntry();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    expect(mockOnConfirm).toHaveBeenCalledTimes(1);
    const release = mockOnConfirm.mock.calls[0]?.[0] as () => Promise<void>;
    expect(router.location?.state).toEqual({ confirm: true });
    let done: Promise<void> = Promise.resolve();
    act(() => {
      done = release();
    });
    await act(async () => {
      await done;
    });
    expect(router.location?.state).toBeNull();
    expect(router.location?.pathname).toBe("/vehicles/42");
    expect(mockOnCancel).not.toHaveBeenCalled();
  });

  it("should not close with a click on the backdrop", async () => {
    renderComponent();
    await waitForEntry();
    fireEvent.click(getDialog());
    expect(mockOnCancel).not.toHaveBeenCalled();
    expect(getDialog()).toHaveAttribute("open");
  });

  it("should say Eliminando… and not respond while pending", async () => {
    renderComponent({ pending: true });
    await waitForEntry();
    const user = userEvent.setup();
    const action = screen.getByRole("button", { name: "Eliminando…" });
    expect(action).toHaveAttribute("aria-disabled", "true");
    await user.click(action);
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    fireEvent(getDialog(), new Event("cancel", { cancelable: true }));
    expect(mockOnConfirm).not.toHaveBeenCalled();
    expect(mockOnCancel).not.toHaveBeenCalled();
  });

  it("should use confirmLabel for the action", async () => {
    renderComponent({
      title: "¿Eliminar AB 123 CD?",
      text: "No se puede deshacer.",
      confirmLabel: "Eliminar vehículo",
    });
    await waitForEntry();
    expect(screen.getByRole("button", { name: "Eliminar vehículo" })).toHaveClass("action--danger");
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent();
    await waitForEntry();
    expect(await axe(container)).toHaveNoViolations();
  });
});
