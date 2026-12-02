import { Car, Plus, WifiOff } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Outlet, useLocation, useNavigate, useOutlet } from "react-router";

import type { JSX } from "react";
import type { ListView } from "@/types/app";
import type { ListStatus } from "@/types/states";

import Action from "@/components/Action/Action";
import PagedList from "@/components/PagedList/PagedList";
import ScreenAlert from "@/components/ScreenAlert/ScreenAlert";
import SkeletonList from "@/components/SkeletonList/SkeletonList";
import StateCard from "@/components/StateCard/StateCard";
import VehicleCard from "@/components/VehicleCard/VehicleCard";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useListAddress } from "@/hooks/useListAddress";
import { useNoticeContext } from "@/hooks/useNoticeContext";

import { listAddress } from "@/helpers/listAddress";

import { texts } from "@/constants/texts";
import { MAX_VEHICLES } from "@/constants/vars";

import "@/pages/MyVehiclesPage/MyVehiclesPage.css";

const MyVehiclesPage = (): JSX.Element => {
  const { vehicleList, enterMyVehicles, showVehiclesPage } = useGuanteraContext();
  const { vehicles, vehicleCount } = vehicleList;
  const { showAlert, clearAlert } = useNoticeContext();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const [entryPage] = useState(() => listAddress.readListView(search).page);
  const outlet = useOutlet();
  const [openedWithWindow] = useState(outlet !== null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<ListStatus>("loading");
  const [arrived, setArrived] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const lastPageRef = useRef<number | null>(null);
  const pageRequestRef = useRef(0);

  useEffect(() => {
    if (!openedWithWindow) headingRef.current?.focus();
  }, [openedWithWindow]);

  useEffect(() => {
    let active = true;
    void enterMyVehicles(entryPage).then((result) => {
      if (!active) return;
      if (result.ok) {
        setStatus("ready");
        setArrived(true);
      } else if (result.reason === "network") setStatus("error");
    });
    return (): void => {
      active = false;
    };
  }, [enterMyVehicles, entryPage, attempt]);

  const handleAdd = (): void => {
    if (vehicleCount >= MAX_VEHICLES) {
      showAlert("vehicleLimitReached", "/");
      return;
    }
    clearAlert();
    void navigate(`/vehiculos/nuevo${search}`);
  };

  const handleDeleteAccount = (): void => {
    clearAlert();
    void navigate(`/eliminar-cuenta${search}`);
  };

  const loadPage = (page: number): void => {
    pageRequestRef.current += 1;
    const request = pageRequestRef.current;
    lastPageRef.current = page;
    setStatus("loading");
    void showVehiclesPage(page).then((result) => {
      if (request !== pageRequestRef.current) return;
      if (result.ok) setStatus("ready");
      else if (result.reason === "network") setStatus("error");
    });
  };

  const shownView = useMemo<ListView | null>(
    () => (arrived ? { page: vehicleList.page, year: null } : null),
    [arrived, vehicleList]
  );

  const { ask } = useListAddress({
    path: "/",
    shown: shownView,
    onAddressChange: (view) => {
      clearAlert();
      loadPage(view.page);
    },
  });

  const handlePageChange = (page: number): void => {
    clearAlert();
    ask({ page, year: null });
    loadPage(page);
  };

  const handleRetry = (): void => {
    clearAlert();
    contentRef.current?.focus();
    if (lastPageRef.current !== null) {
      loadPage(lastPageRef.current);
      return;
    }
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
        {arrived && vehicleCount > 0 ? (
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
      <PagedList
        page={arrived ? vehicleList.page : 1}
        pageCount={arrived ? vehicleList.pageCount : 1}
        busy={status === "loading"}
        onPageChange={handlePageChange}
        contentRef={contentRef}
      >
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
      </PagedList>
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
