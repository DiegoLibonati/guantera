import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";

import "@/pages/EmailConfirmationLinkPage/EmailConfirmationLinkPage.css";

type LinkStatus = "pending" | "expired" | "network";

const EmailConfirmationLinkPage = (): JSX.Element => {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const { reload } = useGuanteraContext();
  const [status, setStatus] = useState<LinkStatus>("pending");
  const confirmedTokenRef = useRef<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const confirm = useCallback(async (): Promise<void> => {
    setStatus("pending");
    const result = await AccountService.confirmEmail(token);
    if (result.ok) {
      await reload();
      void navigate("/", { replace: true });
      return;
    }
    const expired =
      result.kind === "http" &&
      (result.body.code === "linkExpired" || result.body.code === "invalidPayload");
    setStatus(expired ? "expired" : "network");
  }, [navigate, reload, token]);

  useEffect(() => {
    if (confirmedTokenRef.current === token) return;
    confirmedTokenRef.current = token;
    void confirm();
  }, [confirm, token]);

  return (
    <main className="email-confirmation-link-page">
      <h1 ref={headingRef} tabIndex={-1} className="email-confirmation-link-page__title">
        {texts.confirmTitle}
      </h1>
      <p role="status">{status === "pending" ? texts.loading : null}</p>
      {status === "expired" ? (
        <>
          <p role="alert" className="email-confirmation-link-page__alert">
            {texts.linkExpired}
          </p>
          <div className="email-confirmation-link-page__actions">
            <Action
              id="confirmation-sign-in"
              onClick={() => {
                void navigate("/iniciar-sesion", { replace: true });
              }}
            >
              {texts.signIn}
            </Action>
          </div>
        </>
      ) : null}
      {status === "network" ? (
        <>
          <p role="alert" className="email-confirmation-link-page__alert">
            {texts.loadError}
          </p>
          <div className="email-confirmation-link-page__actions">
            <Action
              id="confirmation-retry"
              onClick={() => {
                void confirm();
              }}
            >
              {texts.retry}
            </Action>
          </div>
        </>
      ) : null}
    </main>
  );
};

export default EmailConfirmationLinkPage;
