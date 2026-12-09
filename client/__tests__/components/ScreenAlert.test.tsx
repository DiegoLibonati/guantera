import { act, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { useEffect } from "react";
import { MemoryRouter } from "react-router";

import type { RenderResult } from "@testing-library/react";
import type { UseNoticeContext } from "@/types/hooks";

import ScreenAlert from "@/components/ScreenAlert/ScreenAlert";

import { NoticeProvider } from "@/contexts/NoticeContext/NoticeProvider";

import { useNoticeContext } from "@/hooks/useNoticeContext";

import { expectAlertMessage } from "@tests/__mocks__/icon.mock";

const notice: { current: UseNoticeContext | null } = { current: null };

const Probe = (): null => {
  const context = useNoticeContext();
  useEffect(() => {
    notice.current = context;
  }, [context]);
  return null;
};

const renderComponent = (path = "/vehicles/1"): RenderResult =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <NoticeProvider>
        <Probe />
        <ScreenAlert />
      </NoticeProvider>
    </MemoryRouter>
  );

describe("ScreenAlert", () => {
  afterEach(() => {
    notice.current = null;
  });

  it("should show the alert of the current path in an alert region (FR-016)", () => {
    renderComponent("/vehicles/1");
    act(() => {
      notice.current?.showAlert("serviceDeletedElsewhere", "/vehicles/1");
    });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Este service fue eliminado desde otro dispositivo."
    );
  });

  it("should be an AlertMessage with screen-alert and circle-alert of 20 px (R9)", () => {
    renderComponent("/vehicles/1");
    act(() => {
      notice.current?.showAlert("serviceDeletedElsewhere", "/vehicles/1");
    });
    expectAlertMessage(screen.getByRole("alert"), "screen-alert");
    expect(screen.getByRole("alert")).toHaveTextContent(
      /^Este service fue eliminado desde otro dispositivo\.$/
    );
  });

  it("should show nothing with an alert for another path", () => {
    renderComponent("/vehicles/1/services/5/edit");
    act(() => {
      notice.current?.showAlert("serviceDeletedElsewhere", "/vehicles/1");
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText(/eliminado desde otro dispositivo/)).not.toBeInTheDocument();
  });

  it("should show nothing without an alert", () => {
    renderComponent("/vehicles");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("should go away with clearAlert", () => {
    renderComponent("/vehicles");
    act(() => {
      notice.current?.showAlert("vehicleLimitReached", "/vehicles");
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Llegaste al máximo de 20 vehículos.");
    act(() => {
      notice.current?.clearAlert();
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent("/vehicles");
    act(() => {
      notice.current?.showAlert("vehicleDeletedElsewhere", "/vehicles");
    });
    expect(await axe(container)).toHaveNoViolations();
  });
});
