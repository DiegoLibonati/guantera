import { useRef, useState } from "react";
import { Link } from "react-router";

import type { JSX } from "react";

import AccountMenu from "@/components/AccountMenu/AccountMenu";
import AlertMessage from "@/components/AlertMessage/AlertMessage";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";

import "@/components/AppHeader/AppHeader.css";

const AppHeader = (): JSX.Element => {
  const { status, email, endSession } = useGuanteraContext();
  const [saveError, setSaveError] = useState(false);
  const pendingRef = useRef(false);

  const handleLogout = async (): Promise<void> => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setSaveError(false);
    const result = await AccountService.logout();
    pendingRef.current = false;
    if (result.ok) endSession(null);
    else setSaveError(true);
  };

  return (
    <header className="app-header">
      <div className="app-header__bar">
        <Link to="/vehicles" className="app-header__brand">
          {texts.appName}
        </Link>
        {status === "signedIn" ? (
          <div className="app-header__session">
            <AccountMenu
              email={email ?? ""}
              onLogout={() => {
                void handleLogout();
              }}
            />
          </div>
        ) : null}
      </div>
      {saveError ? (
        <AlertMessage role="alert" className="app-header__alert" text={texts.saveError} />
      ) : null}
    </header>
  );
};

export default AppHeader;
