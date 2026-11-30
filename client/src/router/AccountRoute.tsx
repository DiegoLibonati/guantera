import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { texts } from "@/constants/texts";

export const AccountRoute = (): JSX.Element => {
  const { status, signOutNotice, reload, discardFreshList } = useGuanteraContext();
  const { pathname } = useLocation();

  useEffect(() => {
    if (status === "signedIn" && pathname !== "/") discardFreshList();
  }, [status, pathname, discardFreshList]);

  if (status === "loading") {
    return (
      <main>
        <p role="status">{texts.loading}</p>
      </main>
    );
  }

  if (status === "loadError") {
    return (
      <main>
        <p role="alert">{texts.loadError}</p>
        <Action
          id="load-retry"
          onClick={() => {
            void reload();
          }}
        >
          {texts.retry}
        </Action>
      </main>
    );
  }

  if (status === "signedOut") {
    return (
      <Navigate
        to="/iniciar-sesion"
        replace
        state={signOutNotice ? { notice: signOutNotice } : null}
      />
    );
  }

  return <Outlet />;
};
