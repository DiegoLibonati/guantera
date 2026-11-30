import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import SessionBar from "@/components/SessionBar/SessionBar";

import { useArrivalNotice } from "@/hooks/useArrivalNotice";
import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { formatVehicleItem } from "@/helpers/formatVehicleItem";

import { texts } from "@/constants/texts";
import { MAX_VEHICLES } from "@/constants/vars";

import "@/pages/MyVehiclesPage/MyVehiclesPage.css";

type ListStatus = "loading" | "error" | "ready";

const MyVehiclesPage = (): JSX.Element => {
  const { vehicles, enterMyVehicles } = useGuanteraContext();
  const navigate = useNavigate();
  const { notice, clearNotice } = useArrivalNotice();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState<ListStatus>("loading");
  const [attempt, setAttempt] = useState(0);
  const [limitShown, setLimitShown] = useState(false);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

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
    clearNotice();
    if (vehicles.length >= MAX_VEHICLES) {
      setLimitShown(true);
      return;
    }
    void navigate("/vehiculos/nuevo");
  };

  const handleRetry = (): void => {
    clearNotice();
    setLimitShown(false);
    setStatus("loading");
    setAttempt((current) => current + 1);
  };

  const alertText =
    limitShown || notice === "vehicleLimitReached"
      ? texts.vehicleLimitReached
      : notice === "vehicleDeletedElsewhere"
        ? texts.vehicleDeletedElsewhere
        : null;

  return (
    <main className="my-vehicles-page">
      <h1 ref={headingRef} tabIndex={-1} className="my-vehicles-page__title">
        {texts.myVehiclesTitle}
      </h1>
      <SessionBar />
      <div role="alert" className="my-vehicles-page__alert">
        {alertText}
      </div>
      {status === "loading" ? <p role="status">{texts.loading}</p> : null}
      {status === "error" ? (
        <div className="my-vehicles-page__error">
          <p role="alert" className="my-vehicles-page__alert">
            {texts.loadError}
          </p>
          <div className="my-vehicles-page__actions">
            <Action id="my-vehicles-retry" onClick={handleRetry}>
              {texts.retry}
            </Action>
          </div>
        </div>
      ) : null}
      {status === "ready" ? (
        <>
          <div className="my-vehicles-page__actions">
            <Action id="add-vehicle" onClick={handleAdd}>
              {texts.addVehicle}
            </Action>
          </div>
          {vehicles.length > 0 ? (
            <ul className="my-vehicles-page__list">
              {vehicles.map((vehicle) => (
                <li key={vehicle.id} className="my-vehicles-page__item">
                  <Link to={`/vehiculos/${vehicle.id}`} className="my-vehicles-page__link">
                    {formatVehicleItem(vehicle)}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="my-vehicles-page__empty">{texts.noVehicles}</p>
          )}
        </>
      ) : null}
    </main>
  );
};

export default MyVehiclesPage;
