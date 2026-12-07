import type { JSX } from "react";
import type { StateCardProps } from "@/types/props";

import Icon from "@/components/Icon/Icon";

import "@/components/StateCard/StateCard.css";

const StateCard = ({
  icon,
  title,
  text,
  action,
  headingLevel,
  headingRef,
}: StateCardProps): JSX.Element => (
  <div className="state-card">
    <Icon icon={icon} size="state" className="state-card__icon" />
    {headingLevel === 1 ? (
      <h1 ref={headingRef} tabIndex={-1} className="state-card__title">
        {title}
      </h1>
    ) : (
      <h2 ref={headingRef} className="state-card__title">
        {title}
      </h2>
    )}
    <p className="state-card__text">{text}</p>
    {action ? <div className="state-card__action">{action}</div> : null}
  </div>
);

export default StateCard;
