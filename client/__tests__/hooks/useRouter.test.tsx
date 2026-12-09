import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router";

import type { ReactNode } from "react";
import type { RenderHookResult } from "@testing-library/react";
import type { Location, MemoryRouterProps, NavigateFunction } from "react-router";
import type { UseRouter } from "@/types/hooks";

import { useRouter } from "@/hooks/useRouter";

interface Probe {
  router: UseRouter;
  location: Location;
  navigate: NavigateFunction;
}

const useProbe = (): Probe => ({
  router: useRouter(),
  location: useLocation(),
  navigate: useNavigate(),
});

const renderProbe = (
  entries: NonNullable<MemoryRouterProps["initialEntries"]>
): RenderHookResult<Probe, unknown> =>
  renderHook(useProbe, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
        {children}
      </MemoryRouter>
    ),
  });

describe("useRouter", () => {
  it("should go back to the previous entry when there is history", async () => {
    const { result } = renderProbe(["/vehicles/42"]);
    await act(async () => {
      await result.current.navigate("/vehicles/42/edit");
    });
    act(() => {
      result.current.router.goBack("/vehicles/42");
    });
    expect(result.current.location.pathname).toBe("/vehicles/42");
    await act(async () => {
      await result.current.navigate(1);
    });
    expect(result.current.location.pathname).toBe("/vehicles/42/edit");
  });

  it("should go to /vehicles with replace when it is the only entry", async () => {
    const { result } = renderProbe(["/eliminar-cuenta"]);
    expect(result.current.location.key).toBe("default");
    act(() => {
      result.current.router.goBack();
    });
    expect(result.current.location.pathname).toBe("/vehicles");
    await act(async () => {
      await result.current.navigate(-1);
    });
    expect(result.current.location.pathname).toBe("/vehicles");
  });

  it("should go to the fallback with replace when it is the only entry, without adding an entry", async () => {
    const { result } = renderProbe(["/vehicles/42/edit"]);
    act(() => {
      result.current.router.goBack("/vehicles/42");
    });
    expect(result.current.location.pathname).toBe("/vehicles/42");
    await act(async () => {
      await result.current.navigate(-1);
    });
    expect(result.current.location.pathname).toBe("/vehicles/42");
  });

  it("should keep the page and the year of the address when it goes to the fallback (cambio del 2026-12-02)", () => {
    const { result } = renderProbe(["/vehicles/42/services/7/edit?page=3&year=2019"]);
    act(() => {
      result.current.router.goBack("/vehicles/42");
    });
    expect(result.current.location.pathname).toBe("/vehicles/42");
    expect(result.current.location.search).toBe("?page=3&year=2019");
  });

  it("should keep the page of Mis vehículos when a window of it goes to the fallback", () => {
    const { result } = renderProbe(["/vehicles/new?page=2"]);
    act(() => {
      result.current.router.goBack();
    });
    expect(result.current.location.pathname).toBe("/vehicles");
    expect(result.current.location.search).toBe("?page=2");
  });

  it("should go to /vehicles with replace using goHome", async () => {
    const { result } = renderProbe(["/vehicles", "/x"]);
    act(() => {
      result.current.router.goHome();
    });
    expect(result.current.location.pathname).toBe("/vehicles");
    await act(async () => {
      await result.current.navigate(-1);
    });
    expect(result.current.location.pathname).toBe("/vehicles");
  });

  it("should go to the fallback with replace, keeping the search, from an entry with the entry mark (R9)", async () => {
    const { result } = renderProbe([
      "/vehicles",
      { pathname: "/vehicles/42/services/new", search: "?page=2", state: { entry: true } },
    ]);
    expect(result.current.location.key).not.toBe("default");
    act(() => {
      result.current.router.goBack("/vehicles/42");
    });
    expect(result.current.location.pathname).toBe("/vehicles/42");
    expect(result.current.location.search).toBe("?page=2");
    await act(async () => {
      await result.current.navigate(-1);
    });
    expect(result.current.location.pathname).toBe("/vehicles");
  });
});
