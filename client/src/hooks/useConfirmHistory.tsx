import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";

import type { UseConfirmHistory } from "@/types/hooks";

const CONFIRM_STATE = { confirm: true } as const;

export const useConfirmHistory = (open: boolean, onBack: () => void): UseConfirmHistory => {
  const location = useLocation();
  const navigate = useNavigate();
  const pushedFromKeyRef = useRef<string | null>(null);
  const entryKeyRef = useRef<string | null>(null);
  const releaseRef = useRef<(() => void) | null>(null);
  const onBackRef = useRef(onBack);
  const openRef = useRef(open);

  useEffect(() => {
    onBackRef.current = onBack;
    openRef.current = open;
  });

  useEffect(() => {
    if (!open || pushedFromKeyRef.current !== null || entryKeyRef.current !== null) return;
    pushedFromKeyRef.current = location.key;
    void navigate(`${location.pathname}${location.search}`, {
      replace: false,
      state: CONFIRM_STATE,
    });
  }, [open, navigate, location.key, location.pathname, location.search]);

  useEffect(() => {
    const pushedFromKey = pushedFromKeyRef.current;
    if (pushedFromKey !== null) {
      if (location.key === pushedFromKey) return;
      pushedFromKeyRef.current = null;
      entryKeyRef.current = location.key;
      if (openRef.current && releaseRef.current === null) return;
      releaseRef.current ??= (): void => undefined;
      void navigate(-1);
      return;
    }
    const entryKey = entryKeyRef.current;
    if (entryKey === null || entryKey === location.key) return;
    entryKeyRef.current = null;
    const resolveRelease = releaseRef.current;
    releaseRef.current = null;
    if (resolveRelease) resolveRelease();
    else onBackRef.current();
  }, [location.key, navigate]);

  const release = useCallback((): Promise<void> => {
    if (entryKeyRef.current === null && pushedFromKeyRef.current === null) {
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      const removing = releaseRef.current;
      releaseRef.current = removing
        ? (): void => {
            removing();
            resolve();
          }
        : resolve;
      if (removing === null && entryKeyRef.current !== null) void navigate(-1);
    });
  }, [navigate]);

  return { release };
};
