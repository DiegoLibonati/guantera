import { Navigate, Outlet } from "react-router";

import type { JSX } from "react";

import AuthCard from "@/components/AuthCard/AuthCard";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { texts } from "@/constants/texts";

export const GuestRoute = (): JSX.Element => {
  const { status } = useGuanteraContext();

  if (status === "loading") return <AuthCard title={texts.appName} loading />;

  if (status === "signedIn") return <Navigate to="/vehicles" replace />;

  return <Outlet />;
};
