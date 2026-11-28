import { Navigate, Outlet } from "react-router";

import type { JSX } from "react";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

export const VehicleRoute = (): JSX.Element => {
  const { data } = useGuanteraContext();
  return data ? <Outlet /> : <Navigate to="/" replace />;
};
