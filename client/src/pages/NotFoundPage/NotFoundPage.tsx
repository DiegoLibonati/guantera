import { FileQuestionMark } from "lucide-react";
import { useEffect, useRef } from "react";
import { Link } from "react-router";

import type { JSX } from "react";

import StateCard from "@/components/StateCard/StateCard";

import { texts } from "@/constants/texts";

import "@/pages/NotFoundPage/NotFoundPage.css";

const NotFoundPage = (): JSX.Element => {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <main className="screen not-found-page">
      <StateCard
        icon={FileQuestionMark}
        title={texts.notFound}
        text={texts.notFoundText}
        headingLevel={1}
        headingRef={headingRef}
        action={
          <Link to="/vehicles" replace className="action action--primary">
            {texts.goToMyVehicles}
          </Link>
        }
      />
    </main>
  );
};

export default NotFoundPage;
