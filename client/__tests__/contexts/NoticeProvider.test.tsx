import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router";

import type { ReactNode } from "react";
import type { RenderHookResult } from "@testing-library/react";
import type { Location, NavigateFunction } from "react-router";
import type { UseNoticeContext } from "@/types/hooks";

import { NoticeProvider } from "@/contexts/NoticeContext/NoticeProvider";

import { useNoticeContext } from "@/hooks/useNoticeContext";

interface Probe {
  notice: UseNoticeContext;
  location: Location;
  navigate: NavigateFunction;
}

const useProbe = (): Probe => ({
  notice: useNoticeContext(),
  location: useLocation(),
  navigate: useNavigate(),
});

const renderProbe = (entries: string[] = ["/vehicles"]): RenderHookResult<Probe, unknown> =>
  renderHook(useProbe, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
        <NoticeProvider>{children}</NoticeProvider>
      </MemoryRouter>
    ),
  });

const go = async (result: { current: Probe }, path: string): Promise<void> => {
  await act(async () => {
    await result.current.navigate(path);
  });
};

describe("NoticeProvider", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe("toast", () => {
    it("should start without a toast", () => {
      const { result } = renderProbe();

      expect(result.current.notice.toast).toBeNull();
    });

    it("should keep the key of showToast", () => {
      const { result } = renderProbe();

      act(() => {
        result.current.notice.showToast("recordSaved");
      });

      expect(result.current.notice.toast?.key).toBe("recordSaved");
    });

    it("should replace the toast with a new one and change its id (CL10)", () => {
      const { result } = renderProbe();

      act(() => {
        result.current.notice.showToast("recordSaved");
      });
      const first = result.current.notice.toast;
      act(() => {
        result.current.notice.showToast("vehicleDeleted");
      });

      expect(result.current.notice.toast?.key).toBe("vehicleDeleted");
      expect(result.current.notice.toast?.id).not.toBe(first?.id);
    });

    it("should change the id when the same toast comes twice", () => {
      const { result } = renderProbe();

      act(() => {
        result.current.notice.showToast("recordDeleted");
      });
      const first = result.current.notice.toast;
      act(() => {
        result.current.notice.showToast("recordDeleted");
      });

      expect(result.current.notice.toast?.key).toBe("recordDeleted");
      expect(result.current.notice.toast?.id).not.toBe(first?.id);
    });

    it("should clear the toast 3.000 ms after showToast (RN10)", () => {
      const { result } = renderProbe();

      act(() => {
        result.current.notice.showToast("recordSaved");
      });
      act(() => {
        jest.advanceTimersByTime(2_999);
      });
      expect(result.current.notice.toast?.key).toBe("recordSaved");
      act(() => {
        jest.advanceTimersByTime(1);
      });

      expect(result.current.notice.toast).toBeNull();
    });

    it("should count the 3.000 ms from the last showToast", () => {
      const { result } = renderProbe();

      act(() => {
        result.current.notice.showToast("recordSaved");
      });
      act(() => {
        jest.advanceTimersByTime(2_000);
      });
      act(() => {
        result.current.notice.showToast("vehicleDeleted");
      });
      act(() => {
        jest.advanceTimersByTime(2_999);
      });
      expect(result.current.notice.toast?.key).toBe("vehicleDeleted");
      act(() => {
        jest.advanceTimersByTime(1);
      });

      expect(result.current.notice.toast).toBeNull();
    });

    it("should keep the toast when the path changes", async () => {
      const { result } = renderProbe(["/vehicles/1"]);

      act(() => {
        result.current.notice.showToast("vehicleDeleted");
      });
      await go(result, "/vehicles");

      expect(result.current.notice.toast?.key).toBe("vehicleDeleted");
    });
  });

  describe("alert", () => {
    it("should start without an alert", () => {
      const { result } = renderProbe();

      expect(result.current.notice.alert).toBeNull();
    });

    it("should keep the key and the path of showAlert, and clear it with clearAlert", () => {
      const { result } = renderProbe(["/vehicles/1"]);

      act(() => {
        result.current.notice.showAlert("serviceDeletedElsewhere", "/vehicles/1");
      });
      expect(result.current.notice.alert).toEqual({
        key: "serviceDeletedElsewhere",
        path: "/vehicles/1",
      });
      act(() => {
        result.current.notice.clearAlert();
      });

      expect(result.current.notice.alert).toBeNull();
    });

    it("should not clear the alert by itself", () => {
      const { result } = renderProbe();

      act(() => {
        result.current.notice.showAlert("vehicleLimitReached", "/vehicles");
      });
      act(() => {
        jest.advanceTimersByTime(60_000);
      });

      expect(result.current.notice.alert?.key).toBe("vehicleLimitReached");
    });

    it("should keep an alert left for another path until the path changes to it", async () => {
      const { result } = renderProbe(["/vehicles/1", "/vehicles/1/services/5/edit"]);

      act(() => {
        result.current.notice.showAlert("serviceDeletedElsewhere", "/vehicles/1");
      });
      expect(result.current.notice.alert?.path).toBe("/vehicles/1");
      await act(async () => {
        await result.current.navigate(-1);
      });

      expect(result.current.location.pathname).toBe("/vehicles/1");
      expect(result.current.notice.alert?.key).toBe("serviceDeletedElsewhere");
    });

    it("should clear the alert when the path changes to any other", async () => {
      const { result } = renderProbe(["/vehicles/1"]);

      act(() => {
        result.current.notice.showAlert("serviceDeletedElsewhere", "/vehicles/1");
      });
      await go(result, "/vehicles");

      expect(result.current.notice.alert).toBeNull();
    });

    it("should clear an alert left for another path when the path changes to a third one", async () => {
      const { result } = renderProbe(["/vehicles/1/services/5/edit"]);

      act(() => {
        result.current.notice.showAlert("serviceDeletedElsewhere", "/vehicles/1");
      });
      await go(result, "/vehicles/2");

      expect(result.current.notice.alert).toBeNull();
    });

    it("should replace the alert with a new one", () => {
      const { result } = renderProbe();

      act(() => {
        result.current.notice.showAlert("vehicleDeletedElsewhere", "/vehicles");
      });
      act(() => {
        result.current.notice.showAlert("vehicleLimitReached", "/vehicles");
      });

      expect(result.current.notice.alert).toEqual({
        key: "vehicleLimitReached",
        path: "/vehicles",
      });
    });
  });
});
