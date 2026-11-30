import { useEffect, useState } from "react";
import { Outlet, useParams } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";

import NotFoundPage from "@/pages/NotFoundPage/NotFoundPage";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { parseRouteId } from "@/helpers/parseRouteId";

import { texts } from "@/constants/texts";

type LoadStatus = "loading" | "loadError" | "notFound" | "ready";

interface LoadState {
  vehicleId: number | null;
  status: LoadStatus;
}

export const VehicleRoute = (): JSX.Element => {
  const params = useParams();
  const vehicleId = parseRouteId(params.vehicleId);
  const { vehicle, openVehicle } = useGuanteraContext();
  const [load, setLoad] = useState<LoadState>({ vehicleId: null, status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (vehicleId === null) return;
    let active = true;
    void openVehicle(vehicleId).then((result) => {
      if (!active) return;
      if (result.ok) setLoad({ vehicleId, status: "ready" });
      else if (result.reason === "vehicleNotFound") setLoad({ vehicleId, status: "notFound" });
      else if (result.reason === "network") setLoad({ vehicleId, status: "loadError" });
    });
    return (): void => {
      active = false;
    };
  }, [vehicleId, attempt, openVehicle]);

  if (vehicleId === null) return <NotFoundPage />;

  if (vehicle?.id === vehicleId) return <Outlet />;

  const status = load.vehicleId === vehicleId ? load.status : "loading";

  if (status === "notFound") return <NotFoundPage />;

  if (status === "loadError") {
    return (
      <main>
        <p role="alert">{texts.loadError}</p>
        <Action
          id="vehicle-retry"
          onClick={() => {
            setLoad({ vehicleId, status: "loading" });
            setAttempt((current) => current + 1);
          }}
        >
          {texts.retry}
        </Action>
      </main>
    );
  }

  return (
    <main>
      <p role="status">{texts.loading}</p>
    </main>
  );
};
