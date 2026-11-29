import { Navigate, Outlet } from "react-router";

import type { JSX } from "react";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { texts } from "@/constants/texts";

export const GuestRoute = (): JSX.Element => {
  const { status } = useGuanteraContext();

  if (status === "loading") {
    return (
      <main>
        <p role="status">{texts.loading}</p>
      </main>
    );
  }

  if (status === "signedIn") return <Navigate to="/" replace />;

  return <Outlet />;
};
