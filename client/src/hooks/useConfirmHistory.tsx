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

  useEffect(() => {
    onBackRef.current = onBack;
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
      return;
    }
    const entryKey = entryKeyRef.current;
    if (entryKey === null || entryKey === location.key) return;
    entryKeyRef.current = null;
    const resolveRelease = releaseRef.current;
    releaseRef.current = null;
    if (resolveRelease) resolveRelease();
    else onBackRef.current();
  }, [location.key]);

  const release = useCallback((): Promise<void> => {
    if (entryKeyRef.current === null) return Promise.resolve();
    return new Promise<void>((resolve) => {
      releaseRef.current = resolve;
      void navigate(-1);
    });
  }, [navigate]);

  return { release };
};
