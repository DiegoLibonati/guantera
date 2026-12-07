import { act, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { useEffect } from "react";
import { MemoryRouter } from "react-router";

import type { RenderResult } from "@testing-library/react";
import type { UseNoticeContext } from "@/types/hooks";

import Toast from "@/components/Toast/Toast";

import { NoticeProvider } from "@/contexts/NoticeContext/NoticeProvider";

import { useNoticeContext } from "@/hooks/useNoticeContext";

const notice: { current: UseNoticeContext | null } = { current: null };

const Probe = (): null => {
  const context = useNoticeContext();
  useEffect(() => {
    notice.current = context;
  }, [context]);
  return null;
};

const renderComponent = (): RenderResult =>
  render(
    <MemoryRouter>
      <NoticeProvider>
        <Probe />
        <Toast />
      </NoticeProvider>
    </MemoryRouter>
  );

const show = (key: Parameters<UseNoticeContext["showToast"]>[0]): void => {
  act(() => {
    notice.current?.showToast(key);
  });
  act(() => {
    jest.advanceTimersByTime(0);
  });
};

describe("Toast", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    notice.current = null;
  });

  it("should always have the status region, also without a toast", () => {
    renderComponent();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("should show the text of the toast (RN10)", () => {
    renderComponent();
    show("recordSaved");
    expect(screen.getByRole("status")).toHaveTextContent("Service guardado.");
  });

  it("should draw circle-check at 20 px before the text and announce only the message (CA19)", () => {
    renderComponent();
    show("recordSaved");
    const message = screen.getByRole("status").firstElementChild;
    const icon = message?.firstElementChild;
    expect(message).toHaveClass("toast__message");
    expect(icon?.tagName.toLowerCase()).toBe("svg");
    expect(icon).toHaveClass("icon", "icon--control", "lucide-circle-check");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(message?.lastElementChild?.tagName).toBe("SPAN");
    expect(message?.lastElementChild).toHaveTextContent("Service guardado.");
    expect(screen.getByRole("status")).toHaveTextContent(/^Service guardado\.$/);
  });

  it("should replace the toast with a new one (CL10)", () => {
    renderComponent();
    show("recordSaved");
    show("vehicleDeleted");
    expect(screen.getByRole("status")).toHaveTextContent("Vehículo eliminado.");
    expect(screen.queryByText("Service guardado.")).not.toBeInTheDocument();
  });

  it("should empty the text and put it back when the same toast comes twice", () => {
    renderComponent();
    show("recordDeleted");
    act(() => {
      notice.current?.showToast("recordDeleted");
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    act(() => {
      jest.advanceTimersByTime(0);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Service eliminado.");
  });

  it("should have no text 3 seconds later", () => {
    renderComponent();
    show("plateUpdated");
    act(() => {
      jest.advanceTimersByTime(3_000);
    });
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("should have no accessibility violations", async () => {
    jest.useRealTimers();
    const { container } = renderComponent();
    act(() => {
      notice.current?.showToast("vehicleAdded");
    });
    await screen.findByText("Vehículo agregado.");
    expect(await axe(container)).toHaveNoViolations();
  });
});
