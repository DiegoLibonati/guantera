import { useRef, useState } from "react";
import { Link } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";

import "@/components/AppHeader/AppHeader.css";

const AppHeader = (): JSX.Element => {
  const { status, email, endSession } = useGuanteraContext();
  const [pending, setPending] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const pendingRef = useRef(false);

  const handleLogout = async (): Promise<void> => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setSaveError(false);
    const result = await AccountService.logout();
    pendingRef.current = false;
    setPending(false);
    if (result.ok) endSession(null);
    else setSaveError(true);
  };

  return (
    <header className="app-header">
      <div className="app-header__bar">
        <Link to="/" className="app-header__brand">
          {texts.appName}
        </Link>
        {status === "signedIn" ? (
          <div className="app-header__session">
            <p className="app-header__email">{email}</p>
            <Action
              id="logout"
              variant="text"
              ariaDisabled={pending}
              onClick={() => {
                void handleLogout();
              }}
            >
              {texts.logout}
            </Action>
          </div>
        ) : null}
      </div>
      {saveError ? (
        <p role="alert" className="app-header__alert">
          {texts.saveError}
        </p>
      ) : null}
    </header>
  );
};

export default AppHeader;
