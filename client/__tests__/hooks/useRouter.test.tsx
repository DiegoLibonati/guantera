import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router";

import type { ReactNode } from "react";
import type { RenderHookResult } from "@testing-library/react";
import type { Location, NavigateFunction } from "react-router";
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

const renderProbe = (entries: string[]): RenderHookResult<Probe, unknown> =>
  renderHook(useProbe, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
        {children}
      </MemoryRouter>
    ),
  });

describe("useRouter", () => {
  it("should go back to the previous entry when there is history", async () => {
    const { result } = renderProbe(["/vehiculos/42"]);
    await act(async () => {
      await result.current.navigate("/vehiculos/42/patente/corregir");
    });
    act(() => {
      result.current.router.goBack("/vehiculos/42");
    });
    expect(result.current.location.pathname).toBe("/vehiculos/42");
    await act(async () => {
      await result.current.navigate(1);
    });
    expect(result.current.location.pathname).toBe("/vehiculos/42/patente/corregir");
  });

  it("should go to / with replace when it is the only entry", async () => {
    const { result } = renderProbe(["/eliminar-cuenta"]);
    expect(result.current.location.key).toBe("default");
    act(() => {
      result.current.router.goBack();
    });
    expect(result.current.location.pathname).toBe("/");
    await act(async () => {
      await result.current.navigate(-1);
    });
    expect(result.current.location.pathname).toBe("/");
  });

  it("should go to the fallback with replace when it is the only entry, without adding an entry", async () => {
    const { result } = renderProbe(["/vehiculos/42/patente/corregir"]);
    act(() => {
      result.current.router.goBack("/vehiculos/42");
    });
    expect(result.current.location.pathname).toBe("/vehiculos/42");
    await act(async () => {
      await result.current.navigate(-1);
    });
    expect(result.current.location.pathname).toBe("/vehiculos/42");
  });

  it("should go to / with replace using goHome", async () => {
    const { result } = renderProbe(["/", "/x"]);
    act(() => {
      result.current.router.goHome();
    });
    expect(result.current.location.pathname).toBe("/");
    await act(async () => {
      await result.current.navigate(-1);
    });
    expect(result.current.location.pathname).toBe("/");
  });
});
