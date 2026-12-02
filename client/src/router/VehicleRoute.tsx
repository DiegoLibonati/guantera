import { WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useParams } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import StateCard from "@/components/StateCard/StateCard";
import VehicleScreenSkeleton from "@/components/VehicleScreenSkeleton/VehicleScreenSkeleton";

import NotFoundPage from "@/pages/NotFoundPage/NotFoundPage";
import VehiclePage from "@/pages/VehiclePage/VehiclePage";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { listAddress } from "@/helpers/listAddress";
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
  const { page, year } = listAddress.readListView(useLocation().search);
  const { vehicle, vehicleList, openVehicle } = useGuanteraContext();
  const [load, setLoad] = useState<LoadState>({ vehicleId: null, status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (vehicleId === null) return;
    let active = true;
    void openVehicle(vehicleId, { page, year }).then((result) => {
      if (!active) return;
      if (result.ok) setLoad({ vehicleId, status: "ready" });
      else if (result.reason === "vehicleNotFound") setLoad({ vehicleId, status: "notFound" });
      else if (result.reason === "network") setLoad({ vehicleId, status: "loadError" });
    });
    return (): void => {
      active = false;
    };
  }, [vehicleId, page, year, attempt, openVehicle]);

  if (vehicleId === null) return <NotFoundPage />;

  if (vehicle?.id === vehicleId) return <VehiclePage key={vehicleId} />;

  const status = load.vehicleId === vehicleId ? load.status : "loading";

  if (status === "notFound") return <NotFoundPage />;

  if (status === "loadError") {
    return (
      <main className="screen">
        <StateCard
          icon={WifiOff}
          title={texts.loadErrorTitle}
          text={texts.loadErrorText}
          action={
            <Action
              id="vehicle-retry"
              variant="secondary"
              onClick={() => {
                setLoad({ vehicleId, status: "loading" });
                setAttempt((current) => current + 1);
              }}
            >
              {texts.retry}
            </Action>
          }
        />
      </main>
    );
  }

  const knownPlate =
    vehicleList.vehicles.find((summary) => summary.id === vehicleId)?.plate ?? null;

  return <VehicleScreenSkeleton plate={knownPlate} />;
};
