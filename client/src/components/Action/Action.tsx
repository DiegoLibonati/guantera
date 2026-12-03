import type { JSX } from "react";
import type { ActionProps } from "@/types/props";

import "@/components/Action/Action.css";

const Action = ({
  id,
  variant,
  icon: Icon,
  type,
  ariaLabel,
  ariaDisabled,
  ariaDescribedBy,
  ariaControls,
  pending,
  pendingLabel,
  buttonRef,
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
        ref={buttonRef}
        id={id}
        type={type ?? "button"}
        aria-label={pending ? undefined : ariaLabel}
        aria-disabled={disabled ? "true" : undefined}
        aria-describedby={ariaDescribedBy}
        aria-controls={ariaControls}
        className={["action", `action--${variant}`, className].filter(Boolean).join(" ")}
        onClick={handleClick}
      >
        {Icon ? <Icon aria-hidden="true" strokeWidth={1.75} className="action__icon" /> : null}
        {pending ? pendingLabel : children}
      </button>
      <span className="visually-hidden" aria-live="polite">
        {pending ? pendingLabel : ""}
      </span>
    </>
  );
};

export default Action;
