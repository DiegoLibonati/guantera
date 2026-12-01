import { act, renderHook } from "@testing-library/react";

import { useCoarsePointer } from "@/hooks/useCoarsePointer";

import { countPointerListeners, setCoarsePointer } from "@tests/__mocks__/matchMedia.mock";

describe("useCoarsePointer", () => {
  it("should be false with a mouse", () => {
    const { result } = renderHook(() => useCoarsePointer());

    expect(result.current).toBe(false);
  });

  it("should be true with (pointer: coarse)", () => {
    setCoarsePointer(true);

    const { result } = renderHook(() => useCoarsePointer());

    expect(result.current).toBe(true);
  });

  it("should change when the pointer changes", () => {
    const { result } = renderHook(() => useCoarsePointer());

    act(() => {
      setCoarsePointer(true);
    });
    expect(result.current).toBe(true);
    act(() => {
      setCoarsePointer(false);
    });

    expect(result.current).toBe(false);
  });

  it("should remove its listener when it unmounts", () => {
    const before = countPointerListeners();
    const { unmount } = renderHook(() => useCoarsePointer());
    expect(countPointerListeners()).toBeGreaterThan(before);

    unmount();

    expect(countPointerListeners()).toBe(before);
  });
});
