import { useEffect, useRef } from "react";
import { Navigate, Outlet } from "react-router";

import type { JSX } from "react";
import type { RouteState } from "@/types/app";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

const DELETED_ELSEWHERE: RouteState = { notice: "vehicleDeletedElsewhere" };

export const VehicleRoute = (): JSX.Element => {
  const { vehicle } = useGuanteraContext();
  const hadVehicleRef = useRef(false);

  useEffect(() => {
    if (vehicle) hadVehicleRef.current = true;
  }, [vehicle]);

  if (vehicle) return <Outlet />;
  return <Navigate to="/" replace state={hadVehicleRef.current ? DELETED_ELSEWHERE : null} />;
};
