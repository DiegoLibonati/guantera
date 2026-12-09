import { Pencil, Trash2, WifiOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, Outlet, useLocation, useOutlet } from "react-router";

import type { JSX } from "react";
import type { ListStatus } from "@/types/states";

import Action from "@/components/Action/Action";
import Avatar from "@/components/Avatar/Avatar";
import BackLink from "@/components/BackLink/BackLink";
import Icon from "@/components/Icon/Icon";
import ProfileSkeleton from "@/components/ProfileSkeleton/ProfileSkeleton";
import StateCard from "@/components/StateCard/StateCard";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { texts } from "@/constants/texts";

import "@/pages/ProfilePage/ProfilePage.css";

const ProfilePage = (): JSX.Element => {
  const { email, pendingEmail, enterProfile } = useGuanteraContext();
  const { pathname } = useLocation();
  const outlet = useOutlet();
  const [openedWithWindow] = useState(outlet !== null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState<ListStatus>("loading");
  const attemptRef = useRef(0);
  const enteredRef = useRef(false);

  const load = useCallback((): void => {
    attemptRef.current += 1;
    const attempt = attemptRef.current;
    void enterProfile().then((result) => {
      if (attempt !== attemptRef.current) return;
      if (result.ok) setStatus("ready");
      else if (result.reason === "network") setStatus("error");
    });
  }, [enterProfile]);

  useEffect(() => {
    if (!openedWithWindow) headingRef.current?.focus();
  }, [openedWithWindow]);

  useEffect(() => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    load();
  }, [load]);

  const handleRetry = (): void => {
    setStatus("loading");
    load();
  };

  return (
    <main className="screen profile-page">
      <BackLink />
      <h1 ref={headingRef} tabIndex={-1}>
        {texts.profileTitle}
      </h1>
      {status === "loading" ? <ProfileSkeleton /> : null}
      {status === "error" ? (
        <StateCard
          icon={WifiOff}
          title={texts.loadErrorTitle}
          text={texts.loadErrorText}
          action={
            <Action id="profile-retry" variant="secondary" onClick={handleRetry}>
              {texts.retry}
            </Action>
          }
        />
      ) : null}
      {status === "ready" ? (
        <>
          <div className="profile-page__identity">
            <Avatar size="profile" />
            <p className="profile-page__email">{email}</p>
          </div>
          <section className="profile-page__card" aria-labelledby="profile-email-title">
            <h2 id="profile-email-title">{texts.emailCardTitle}</h2>
            <p>{email}</p>
            <p role="status" className="profile-page__pending live-region">
              {pendingEmail === null ? "" : texts.emailChangePending(pendingEmail)}
            </p>
            <Link
              id="change-email"
              to="/profile/email"
              className="action action--secondary profile-page__action"
            >
              <Icon icon={Pencil} size="control" className="action__icon" />
              {texts.changeEmail}
            </Link>
          </section>
          <section className="profile-page__card" aria-labelledby="profile-password-title">
            <h2 id="profile-password-title">{texts.passwordCardTitle}</h2>
            <Link
              id="change-password"
              to="/profile/password"
              className="action action--secondary profile-page__action"
            >
              <Icon icon={Pencil} size="control" className="action__icon" />
              {texts.changePassword}
            </Link>
          </section>
          <div className="profile-page__footer">
            <Link
              id="delete-account"
              to="/profile/delete-account"
              className="action action--dangerText"
            >
              <Icon icon={Trash2} size="control" className="action__icon" />
              {texts.deleteAccount}
            </Link>
          </div>
        </>
      ) : null}
      <Outlet key={pathname} />
    </main>
  );
};

export default ProfilePage;
