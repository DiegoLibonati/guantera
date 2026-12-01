import { useSyncExternalStore } from "react";

import type { UseCoarsePointer } from "@/types/hooks";

const COARSE_POINTER_QUERY = "(pointer: coarse)";

const subscribe = (onChange: () => void): (() => void) => {
  const query = window.matchMedia(COARSE_POINTER_QUERY);
  query.addEventListener("change", onChange);
  return (): void => {
    query.removeEventListener("change", onChange);
  };
};

const getSnapshot = (): boolean => window.matchMedia(COARSE_POINTER_QUERY).matches;

export const useCoarsePointer = (): UseCoarsePointer =>
  useSyncExternalStore(subscribe, getSnapshot);
