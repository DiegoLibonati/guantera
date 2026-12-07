import type { JSX } from "react";
import type { ActionProps } from "@/types/props";

import Icon from "@/components/Icon/Icon";

import "@/components/Action/Action.css";

const Action = ({
  id,
  variant,
  icon,
  iconPosition,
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
  const iconAtEnd = icon !== undefined && iconPosition === "end";
  const iconElement = icon ? <Icon icon={icon} size="control" className="action__icon" /> : null;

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
        className={[
          "action",
          `action--${variant}`,
          iconAtEnd ? "action--icon-end" : null,
          className,
        ]
          .filter(Boolean)
          .join(" ")}
        onClick={handleClick}
      >
        {iconAtEnd ? null : iconElement}
        {pending ? pendingLabel : children}
        {iconAtEnd ? iconElement : null}
      </button>
      <span className="visually-hidden" aria-live="polite">
        {pending ? pendingLabel : ""}
      </span>
    </>
  );
};

export default Action;
