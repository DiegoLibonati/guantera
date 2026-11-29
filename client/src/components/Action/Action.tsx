import type { JSX } from "react";
import type { ActionProps } from "@/types/props";

import "@/components/Action/Action.css";

const Action = ({
  id,
  type,
  ariaLabel,
  ariaDisabled,
  ariaDescribedBy,
  pending,
  pendingLabel,
  children,
  className,
  onClick,
}: ActionProps): JSX.Element => {
  const disabled = ariaDisabled === true || pending === true;

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>): void => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <>
      <button
        id={id}
        type={type ?? "button"}
        aria-label={pending ? undefined : ariaLabel}
        aria-disabled={disabled ? "true" : undefined}
        aria-describedby={ariaDescribedBy}
        className={["action", className].filter(Boolean).join(" ")}
        onClick={handleClick}
      >
        {pending ? pendingLabel : children}
      </button>
      <span className="visually-hidden" aria-live="polite">
        {pending ? pendingLabel : ""}
      </span>
    </>
  );
};

export default Action;
