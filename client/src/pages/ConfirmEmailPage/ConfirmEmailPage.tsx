import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation } from "react-router";

import type { JSX } from "react";
import type { RouteState } from "@/types/app";

import Action from "@/components/Action/Action";
import AlertMessage from "@/components/AlertMessage/AlertMessage";
import AuthCard from "@/components/AuthCard/AuthCard";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";

import "@/pages/ConfirmEmailPage/ConfirmEmailPage.css";

type ResendOutcome = "resent" | "emailRateLimited" | "saveError";

const ConfirmEmailPage = (): JSX.Element => {
  const location = useLocation();
  const state = location.state as RouteState | null;
  const email = state?.email;
  const [outcome, setOutcome] = useState<ResendOutcome | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  if (!email) return <Navigate to="/iniciar-sesion" replace />;

  const handleResend = async (): Promise<void> => {
    if (pendingRef.current) return;
    pendingRef.current = true;
    setPending(true);
    setOutcome(null);
    const result = await AccountService.resendConfirmation(email);
    pendingRef.current = false;
    setPending(false);
    if (result.ok) setOutcome("resent");
    else if (result.kind === "http" && result.body.code === "emailRateLimited") {
      setOutcome("emailRateLimited");
    } else setOutcome("saveError");
  };

  return (
    <AuthCard title={texts.confirmTitle} headingRef={headingRef}>
      <p>{state.confirm === "pending" ? texts.confirmPending(email) : texts.confirmSent(email)}</p>
      <div className="confirm-email-page__actions">
        <Action
          variant="primary"
          id="confirm-email-resend"
          pending={pending}
          pendingLabel={texts.sending}
          onClick={() => {
            void handleResend();
          }}
        >
          {texts.resendLink}
        </Action>
      </div>
      <p role="status" className="live-region">
        {outcome === "resent" ? texts.confirmResent(email) : null}
      </p>
      <div role="alert" className="confirm-email-page__alert live-region">
        {outcome === "emailRateLimited" || outcome === "saveError" ? (
          <AlertMessage text={texts[outcome]} />
        ) : null}
      </div>
      <div className="confirm-email-page__links">
        <Link to="/iniciar-sesion">{texts.backToLogin}</Link>
      </div>
    </AuthCard>
  );
};

export default ConfirmEmailPage;
