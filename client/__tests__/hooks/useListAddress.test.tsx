import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router";

import type { ReactNode } from "react";
import type { RenderHookResult } from "@testing-library/react";
import type { Location, NavigateFunction } from "react-router";
import type { ListView } from "@/types/app";
import type { UseListAddress } from "@/types/hooks";

import { useListAddress } from "@/hooks/useListAddress";

interface Probe {
  address: UseListAddress;
  location: Location;
  navigate: NavigateFunction;
}

interface Props {
  shown: ListView | null;
}

const mockOnAddressChange = jest.fn();

const renderProbe = (
  entries: string[],
  shown: ListView | null = null
): RenderHookResult<Probe, Props> =>
  renderHook(
    ({ shown: current }: Props) => ({
      address: useListAddress({
        path: "/vehiculos/42",
        shown: current,
        onAddressChange: mockOnAddressChange,
      }),
      location: useLocation(),
      navigate: useNavigate(),
    }),
    {
      initialProps: { shown },
      wrapper: ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
          {children}
        </MemoryRouter>
      ),
    }
  );

describe("useListAddress", () => {
  it("should read the page and the year of the address", () => {
    const { result } = renderProbe(["/vehiculos/42?pagina=3&anio=2019"]);
    expect(result.current.address.address).toEqual({ page: 3, year: 2019 });
  });

  it("should write the view asked with replace, keeping the state, and not call onAddressChange", () => {
    const { result } = renderProbe([
      "/",
      { pathname: "/vehiculos/42", state: { from: "lista" } } as never,
    ]);
    act(() => {
      result.current.address.ask({ page: 2, year: 2019 });
    });
    expect(result.current.location.pathname).toBe("/vehiculos/42");
    expect(result.current.location.search).toBe("?pagina=2&anio=2019");
    expect(result.current.location.state).toEqual({ from: "lista" });
    expect(mockOnAddressChange).not.toHaveBeenCalled();
    act(() => {
      void result.current.navigate(-1);
    });
    expect(result.current.location.pathname).toBe("/");
  });

  it("should not navigate when the view asked is already in the address", () => {
    const { result } = renderProbe(["/vehiculos/42?pagina=2"]);
    const key = result.current.location.key;
    act(() => {
      result.current.address.ask({ page: 2, year: null });
    });
    expect(result.current.location.key).toBe(key);
  });

  it("should call onAddressChange when the address changes from outside", async () => {
    const { result } = renderProbe(["/vehiculos/42"]);
    await act(async () => {
      await result.current.navigate("/vehiculos/42?pagina=4");
    });
    expect(mockOnAddressChange).toHaveBeenCalledTimes(1);
    expect(mockOnAddressChange).toHaveBeenCalledWith({ page: 4, year: null });
  });

  it("should not call onAddressChange when the app mounts", () => {
    renderProbe(["/vehiculos/42?pagina=4"]);
    expect(mockOnAddressChange).not.toHaveBeenCalled();
  });

  it("should correct the address with the view shown", () => {
    const { result, rerender } = renderProbe(["/", "/vehiculos/42?pagina=9"]);
    rerender({ shown: { page: 4, year: null } });
    expect(result.current.location.search).toBe("?pagina=4");
    expect(mockOnAddressChange).not.toHaveBeenCalled();
    act(() => {
      void result.current.navigate(-1);
    });
    expect(result.current.location.pathname).toBe("/");
  });

  it("should wait for a window to close before correcting the address", async () => {
    const { result, rerender } = renderProbe(["/vehiculos/42?pagina=9"]);
    await act(async () => {
      await result.current.navigate("/vehiculos/42/patente/corregir?pagina=9");
    });
    rerender({ shown: { page: 4, year: null } });
    expect(result.current.location.search).toBe("?pagina=9");
    await act(async () => {
      await result.current.navigate(-1);
    });
    expect(result.current.location.pathname).toBe("/vehiculos/42");
    expect(result.current.location.search).toBe("?pagina=4");
  });

  it("should wait for a confirmation to close before correcting the address", async () => {
    const { result, rerender } = renderProbe(["/vehiculos/42?pagina=9"]);
    await act(async () => {
      await result.current.navigate("/vehiculos/42?pagina=9", { state: { confirm: true } });
    });
    rerender({ shown: { page: 4, year: null } });
    expect(result.current.location.state).toEqual({ confirm: true });
    expect(result.current.location.search).toBe("?pagina=9");
    await act(async () => {
      await result.current.navigate(-1);
    });
    expect(result.current.location.search).toBe("?pagina=4");
  });
});
