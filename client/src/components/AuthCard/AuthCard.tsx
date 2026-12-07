import type { JSX } from "react";
import type { AuthCardProps } from "@/types/props";

import Icon from "@/components/Icon/Icon";

import { texts } from "@/constants/texts";

import "@/components/AuthCard/AuthCard.css";

const AuthCard = ({
  title,
  icon,
  text,
  loading,
  headingRef,
  children,
}: AuthCardProps): JSX.Element => {
  const heading =
    title === undefined ? null : (
      <h1 ref={headingRef} tabIndex={-1} className="auth-card__title">
        {title}
      </h1>
    );

  return (
    <main className="auth-card-screen">
      <div className="auth-card">
        <div className="auth-card__identity">
          <p className="auth-card__brand">{texts.appName}</p>
          <p className="auth-card__tagline">{texts.tagline}</p>
        </div>
        {loading ? (
          <>
            <div className="auth-card__skeleton" aria-hidden="true" />
            <p role="status" className="visually-hidden">
              {texts.loading}
            </p>
          </>
        ) : (
          <>
            {icon ? (
              <div className="auth-card__state">
                <Icon icon={icon} size="state" className="auth-card__icon" />
                {heading}
                {text === undefined ? null : <p>{text}</p>}
              </div>
            ) : (
              heading
            )}
            {children}
          </>
        )}
      </div>
    </main>
  );
};

export default AuthCard;
