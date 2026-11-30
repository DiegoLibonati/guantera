import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";

import { texts } from "@/constants/texts";

import "@/pages/NotFoundPage/NotFoundPage.css";

const NotFoundPage = (): JSX.Element => {
  const navigate = useNavigate();
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <main className="not-found-page">
      <h1 ref={headingRef} tabIndex={-1} className="not-found-page__title">
        {texts.notFound}
      </h1>
      <div className="not-found-page__actions">
        <Action
          id="not-found-back"
          onClick={() => {
            void navigate("/", { replace: true });
          }}
        >
          {texts.backToMyVehicles}
        </Action>
      </div>
    </main>
  );
};

export default NotFoundPage;
