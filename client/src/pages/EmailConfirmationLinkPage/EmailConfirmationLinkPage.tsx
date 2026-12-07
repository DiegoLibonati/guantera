import { Link2Off, WifiOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import AuthCard from "@/components/AuthCard/AuthCard";
import StateCard from "@/components/StateCard/StateCard";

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
    if (status !== "pending") headingRef.current?.focus();
  }, [status]);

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

  if (status === "pending") return <AuthCard title={texts.confirmTitle} loading />;

  if (status === "expired") {
    return (
      <AuthCard
        title={texts.linkExpiredTitle}
        icon={Link2Off}
        text={texts.confirmLinkExpired}
        headingRef={headingRef}
      >
        <div className="email-confirmation-link-page__actions">
          <Link to="/iniciar-sesion" replace className="action action--primary">
            {texts.signIn}
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={texts.confirmTitle} headingRef={headingRef}>
      <StateCard
        icon={WifiOff}
        title={texts.loadErrorTitle}
        text={texts.loadErrorText}
        action={
          <Action
            variant="secondary"
            id="confirmation-retry"
            onClick={() => {
              void confirm();
            }}
          >
            {texts.retry}
          </Action>
        }
      />
    </AuthCard>
  );
};

export default EmailConfirmationLinkPage;
