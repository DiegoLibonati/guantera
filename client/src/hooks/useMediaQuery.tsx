import { useCallback, useSyncExternalStore } from "react";

import type { UseMediaQuery } from "@/types/hooks";

export const useMediaQuery = (query: string): UseMediaQuery => {
  const subscribe = useCallback(
    (onChange: () => void): (() => void) => {
      const mediaQueryList = window.matchMedia(query);
      mediaQueryList.addEventListener("change", onChange);
      return (): void => {
        mediaQueryList.removeEventListener("change", onChange);
      };
    },
    [query]
  );

  const getSnapshot = useCallback((): boolean => window.matchMedia(query).matches, [query]);

  return useSyncExternalStore(subscribe, getSnapshot);
};
