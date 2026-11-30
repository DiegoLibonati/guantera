import { useLocation, useNavigate } from "react-router";

import type { UseRouter } from "@/types/hooks";

export const useRouter = (): UseRouter => {
  const location = useLocation();
  const navigate = useNavigate();

  const goHome = (): void => {
    void navigate("/", { replace: true });
  };

  const goBack = (fallback = "/"): void => {
    if (location.key === "default") {
      void navigate(fallback, { replace: true });
      return;
    }
    void navigate(-1);
  };

  return { goBack, goHome };
};
