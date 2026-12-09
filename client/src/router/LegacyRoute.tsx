import { Navigate, Outlet, useLocation } from "react-router";

import type { JSX } from "react";
import type { RouteState } from "@/types/app";

import { toCurrentAddress } from "@/helpers/toCurrentAddress";

export const LegacyRoute = (): JSX.Element => {
  const location = useLocation();
  const state = location.state as RouteState | null;
  const current = toCurrentAddress({ pathname: location.pathname, search: location.search });

  if (current === null) return <Outlet />;

  const firstEntry = location.key === "default";

  return <Navigate to={current} replace state={firstEntry ? { ...state, entry: true } : state} />;
};
