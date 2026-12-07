import { Link2Off, MailCheck, MailX, WifiOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import AuthCard from "@/components/AuthCard/AuthCard";
import StateCard from "@/components/StateCard/StateCard";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";
import { PROFILE_PATH } from "@/constants/vars";

import "@/pages/EmailChangeLinkPage/EmailChangeLinkPage.css";

type EmailChangeLinkStatus = "pending" | "changed" | "expired" | "taken" | "network";

const EmailChangeLinkPage = (): JSX.Element => {
  const { token = "" } = useParams();
  const [status, setStatus] = useState<EmailChangeLinkStatus>("pending");
  const [newEmail, setNewEmail] = useState("");
  const confirmedTokenRef = useRef<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (status !== "pending") headingRef.current?.focus();
  }, [status]);

  const confirm = useCallback(async (): Promise<void> => {
    setStatus("pending");
    const result = await AccountService.confirmEmailChange(token);
    if (result.ok) {
      setNewEmail(result.data.email);
      setStatus("changed");
      return;
    }
    if (result.kind === "http") {
      const { code } = result.body;
      if (code === "linkExpired" || code === "invalidPayload") {
        setStatus("expired");
        return;
      }
      if (code === "emailTaken") {
        setStatus("taken");
        return;
      }
    }
    setStatus("network");
  }, [token]);

  useEffect(() => {
    if (confirmedTokenRef.current === token) return;
    confirmedTokenRef.current = token;
    void confirm();
  }, [confirm, token]);

  if (status === "pending") return <AuthCard loading />;

  if (status === "network") {
    return (
      <AuthCard>
        <StateCard
          icon={WifiOff}
          title={texts.loadErrorTitle}
          text={texts.loadErrorText}
          headingLevel={1}
          headingRef={headingRef}
          action={
            <Action
              variant="secondary"
              id="email-change-retry"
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
  }

  const content = {
    changed: {
      icon: MailCheck,
      title: texts.emailChangedTitle,
      text: texts.emailChangedText(newEmail),
    },
    expired: { icon: Link2Off, title: texts.linkExpiredTitle, text: texts.emailChangeLinkExpired },
    taken: { icon: MailX, title: texts.emailChangeFailedTitle, text: texts.emailChangeFailedText },
  }[status];

  return (
    <AuthCard title={content.title} icon={content.icon} text={content.text} headingRef={headingRef}>
      <div className="email-change-link-page__actions">
        <Link to={PROFILE_PATH} replace className="action action--primary">
          {texts.continue}
        </Link>
      </div>
    </AuthCard>
  );
};

export default EmailChangeLinkPage;
