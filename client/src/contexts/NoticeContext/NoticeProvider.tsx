import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router";

import type { JSX } from "react";
import type { AlertKey, ToastKey } from "@/types/app";
import type { NoticeContext as NoticeContextT } from "@/types/contexts";
import type { NoticeProviderProps } from "@/types/props";

import { NoticeContext } from "@/contexts/NoticeContext/NoticeContext";

import { TOAST_DURATION_MS } from "@/constants/vars";

export const NoticeProvider = ({ children }: NoticeProviderProps): JSX.Element => {
  const { pathname } = useLocation();
  const [toast, setToast] = useState<NoticeContextT["toast"]>(null);
  const [alert, setAlert] = useState<NoticeContextT["alert"]>(null);
  const toastIdRef = useRef(0);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setAlert((current) => (current !== null && current.path !== pathname ? null : current));
  }, [pathname]);

  useEffect(
    () => (): void => {
      if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
    },
    []
  );

  const showToast = useCallback((key: ToastKey): void => {
    if (toastTimerRef.current !== null) clearTimeout(toastTimerRef.current);
    toastIdRef.current += 1;
    setToast({ key, id: toastIdRef.current });
    toastTimerRef.current = setTimeout(() => {
      toastTimerRef.current = null;
      setToast(null);
    }, TOAST_DURATION_MS);
  }, []);

  const showAlert = useCallback((key: AlertKey, path: string): void => {
    setAlert({ key, path });
  }, []);

  const clearAlert = useCallback((): void => {
    setAlert(null);
  }, []);

  const value = useMemo(
    () => ({ toast, showToast, alert, showAlert, clearAlert }),
    [toast, showToast, alert, showAlert, clearAlert]
  );

  return <NoticeContext.Provider value={value}>{children}</NoticeContext.Provider>;
};
