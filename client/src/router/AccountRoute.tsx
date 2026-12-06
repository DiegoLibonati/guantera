import { WifiOff } from "lucide-react";
import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import AppHeader from "@/components/AppHeader/AppHeader";
import BackLink from "@/components/BackLink/BackLink";
import ProfileSkeleton from "@/components/ProfileSkeleton/ProfileSkeleton";
import SkeletonList from "@/components/SkeletonList/SkeletonList";
import StateCard from "@/components/StateCard/StateCard";
import Toast from "@/components/Toast/Toast";
import VehicleScreenSkeleton from "@/components/VehicleScreenSkeleton/VehicleScreenSkeleton";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { texts } from "@/constants/texts";
import { PROFILE_PATH } from "@/constants/vars";

const ADD_VEHICLE_PATH = "/vehiculos/nuevo";

const isProfilePath = (pathname: string): boolean =>
  pathname === PROFILE_PATH || pathname.startsWith(`${PROFILE_PATH}/`);

const isVehiclePath = (pathname: string): boolean =>
  pathname.startsWith("/vehiculos/") &&
  pathname !== ADD_VEHICLE_PATH &&
  pathname !== `${ADD_VEHICLE_PATH}/`;

export const AccountRoute = (): JSX.Element => {
  const { status, signOutNotice, reload, discardFreshList } = useGuanteraContext();
  const { pathname } = useLocation();
  const vehiclePath = isVehiclePath(pathname);
  const profilePath = isProfilePath(pathname);

  useEffect(() => {
    if (status === "signedIn" && (vehiclePath || profilePath)) discardFreshList();
  }, [status, vehiclePath, profilePath, discardFreshList]);

  if (status === "signedOut") {
    return (
      <Navigate
        to="/iniciar-sesion"
        replace
        state={signOutNotice ? { notice: signOutNotice } : null}
      />
    );
  }

  if (status === "loading") {
    return (
      <>
        <AppHeader />
        {vehiclePath ? <VehicleScreenSkeleton plate={null} /> : null}
        {profilePath ? (
          <main className="screen profile-page">
            <BackLink />
            <h1>{texts.profileTitle}</h1>
            <ProfileSkeleton />
          </main>
        ) : null}
        {vehiclePath || profilePath ? null : (
          <main className="screen">
            <h1>{texts.myVehiclesTitle}</h1>
            <SkeletonList variant="vehicle" />
          </main>
        )}
      </>
    );
  }

  if (status === "loadError") {
    return (
      <>
        <AppHeader />
        <main className="screen">
          <StateCard
            icon={WifiOff}
            title={texts.loadErrorTitle}
            text={texts.loadErrorText}
            action={
              <Action
                id="load-retry"
                variant="secondary"
                onClick={() => {
                  void reload();
                }}
              >
                {texts.retry}
              </Action>
            }
          />
        </main>
      </>
    );
  }

  return (
    <>
      <AppHeader />
      <Outlet />
      <Toast />
    </>
  );
};
