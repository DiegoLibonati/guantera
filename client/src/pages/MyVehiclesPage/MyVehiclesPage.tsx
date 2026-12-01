import { Car, Plus, WifiOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate, useOutlet } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import ScreenAlert from "@/components/ScreenAlert/ScreenAlert";
import SkeletonList from "@/components/SkeletonList/SkeletonList";
import StateCard from "@/components/StateCard/StateCard";
import VehicleCard from "@/components/VehicleCard/VehicleCard";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useNoticeContext } from "@/hooks/useNoticeContext";

import { texts } from "@/constants/texts";
import { MAX_VEHICLES } from "@/constants/vars";

import "@/pages/MyVehiclesPage/MyVehiclesPage.css";

type ListStatus = "loading" | "error" | "ready";

const MyVehiclesPage = (): JSX.Element => {
  const { vehicles, enterMyVehicles } = useGuanteraContext();
  const { showAlert, clearAlert } = useNoticeContext();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const outlet = useOutlet();
  const [openedWithWindow] = useState(outlet !== null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState<ListStatus>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!openedWithWindow) headingRef.current?.focus();
  }, [openedWithWindow]);

  useEffect(() => {
    let active = true;
    void enterMyVehicles().then((result) => {
      if (!active) return;
      if (result.ok) setStatus("ready");
      else if (result.reason === "network") setStatus("error");
    });
    return (): void => {
      active = false;
    };
  }, [enterMyVehicles, attempt]);

  const handleAdd = (): void => {
    if (vehicles.length >= MAX_VEHICLES) {
      showAlert("vehicleLimitReached", "/");
      return;
    }
    clearAlert();
    void navigate("/vehiculos/nuevo");
  };

  const handleDeleteAccount = (): void => {
    clearAlert();
    void navigate("/eliminar-cuenta");
  };

  const handleRetry = (): void => {
    clearAlert();
    setStatus("loading");
    setAttempt((current) => current + 1);
  };

  const ready = status === "ready";

  return (
    <main className="screen my-vehicles-page">
      <div className="my-vehicles-page__header">
        <h1 ref={headingRef} tabIndex={-1} className="my-vehicles-page__title">
          {texts.myVehiclesTitle}
        </h1>
        {ready && vehicles.length > 0 ? (
          <Action
            id="add-vehicle"
            variant="primary"
            icon={Plus}
            className="my-vehicles-page__add"
            onClick={handleAdd}
          >
            {texts.addVehicle}
          </Action>
        ) : null}
      </div>
      <ScreenAlert />
      {status === "loading" ? <SkeletonList variant="vehicle" /> : null}
      {status === "error" ? (
        <StateCard
          icon={WifiOff}
          title={texts.loadErrorTitle}
          text={texts.loadErrorText}
          action={
            <Action id="my-vehicles-retry" variant="secondary" onClick={handleRetry}>
              {texts.retry}
            </Action>
          }
        />
      ) : null}
      {ready && vehicles.length > 0 ? (
        <ul className="my-vehicles-page__list">
          {vehicles.map((vehicle) => (
            <VehicleCard key={vehicle.id} vehicle={vehicle} />
          ))}
        </ul>
      ) : null}
      {ready && vehicles.length === 0 ? (
        <StateCard
          icon={Car}
          title={texts.noVehicles}
          text={texts.noVehiclesText}
          action={
            <Action id="empty-add-vehicle" variant="primary" icon={Plus} onClick={handleAdd}>
              {texts.addVehicle}
            </Action>
          }
        />
      ) : null}
      <div className="my-vehicles-page__footer">
        <Action id="delete-account" variant="dangerText" onClick={handleDeleteAccount}>
          {texts.deleteAccount}
        </Action>
      </div>
      <Outlet key={pathname} />
    </main>
  );
};

export default MyVehiclesPage;
