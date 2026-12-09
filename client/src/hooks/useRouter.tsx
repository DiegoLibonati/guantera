import { useLocation, useNavigate } from "react-router";

import type { RouteState } from "@/types/app";
import type { UseRouter } from "@/types/hooks";

export const useRouter = (): UseRouter => {
  const location = useLocation();
  const navigate = useNavigate();

  const goHome = (): void => {
    void navigate("/vehicles", { replace: true });
  };

  const goBack = (fallback = "/vehicles"): void => {
    const state = location.state as RouteState | null;
    if (location.key === "default" || state?.entry === true) {
      void navigate({ pathname: fallback, search: location.search }, { replace: true });
      return;
    }
    void navigate(-1);
  };

  return { goBack, goHome };
};
