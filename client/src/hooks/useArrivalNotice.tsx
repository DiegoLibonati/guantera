import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";

import type { NoticeKey, RouteState } from "@/types/app";
import type { UseArrivalNotice } from "@/types/hooks";

export const useArrivalNotice = (): UseArrivalNotice => {
  const location = useLocation();
  const navigate = useNavigate();
  const incoming = (location.state as RouteState | null)?.notice;
  const [notice, setNotice] = useState<NoticeKey | null>(incoming ?? null);

  useEffect(() => {
    if (incoming === undefined) return;
    setNotice(incoming);
    void navigate(location.pathname, { replace: true, state: null });
  }, [incoming, location.pathname, navigate]);

  const clearNotice = useCallback((): void => {
    setNotice(null);
  }, []);

  return { notice, clearNotice };
};
