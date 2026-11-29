import { useRef, useState } from "react";
import { useNavigate } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";

import "@/components/SessionBar/SessionBar.css";

const SessionBar = (): JSX.Element => {
  const { email, endSession } = useGuanteraContext();
  const navigate = useNavigate();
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
    <div className="session-bar">
      <p className="session-bar__email">{email ? texts.signedInAs(email) : null}</p>
      <Action
        id="logout"
        ariaDisabled={pending}
        onClick={() => {
          void handleLogout();
        }}
      >
        {texts.logout}
      </Action>
      <Action
        id="delete-account"
        onClick={() => {
          void navigate("/eliminar-cuenta");
        }}
      >
        {texts.deleteAccount}
      </Action>
      {saveError ? (
        <div role="alert" className="session-bar__alert">
          {texts.saveError}
        </div>
      ) : null}
    </div>
  );
};

export default SessionBar;
