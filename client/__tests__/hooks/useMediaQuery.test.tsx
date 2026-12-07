import { act, renderHook } from "@testing-library/react";

import { useMediaQuery } from "@/hooks/useMediaQuery";

import { COARSE_POINTER_QUERY, HOVER_QUERY, WIDE_SCREEN_QUERY } from "@/constants/vars";

import { countMediaQueryListeners, setMediaQuery } from "@tests/__mocks__/matchMedia.mock";

describe("useMediaQuery", () => {
  it("should be false when the query does not match", () => {
    const { result } = renderHook(() => useMediaQuery(WIDE_SCREEN_QUERY));

    expect(result.current).toBe(false);
  });

  it("should be true when the query matches on mount", () => {
    setMediaQuery(COARSE_POINTER_QUERY, true);

    const { result } = renderHook(() => useMediaQuery(COARSE_POINTER_QUERY));

    expect(result.current).toBe(true);
  });

  it("should change when its query changes", () => {
    const { result } = renderHook(() => useMediaQuery(WIDE_SCREEN_QUERY));

    act(() => {
      setMediaQuery(WIDE_SCREEN_QUERY, true);
    });
    expect(result.current).toBe(true);
    act(() => {
      setMediaQuery(WIDE_SCREEN_QUERY, false);
    });

    expect(result.current).toBe(false);
  });

  it("should not change when another query changes", () => {
    const { result } = renderHook(() => useMediaQuery(WIDE_SCREEN_QUERY));

    act(() => {
      setMediaQuery(HOVER_QUERY, true);
    });

    expect(result.current).toBe(false);
  });

  it("should remove its listener when it unmounts", () => {
    const before = countMediaQueryListeners();
    const { unmount } = renderHook(() => useMediaQuery(WIDE_SCREEN_QUERY));
    expect(countMediaQueryListeners()).toBeGreaterThan(before);

    unmount();

    expect(countMediaQueryListeners()).toBe(before);
  });
});
