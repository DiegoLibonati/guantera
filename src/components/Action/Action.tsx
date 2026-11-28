import type { JSX } from "react";
import type { ActionProps } from "@/types/props";

import "@/components/Action/Action.css";

const Action = ({
  id,
  type,
  ariaLabel,
  ariaDisabled,
  ariaDescribedBy,
  children,
  className,
  onClick,
}: ActionProps): JSX.Element => {
  const handleClick = (event: React.MouseEvent<HTMLButtonElement>): void => {
    if (ariaDisabled) return;
    onClick?.(event);
  };

  return (
    <button
      id={id}
      type={type ?? "button"}
      aria-label={ariaLabel}
      aria-disabled={ariaDisabled ? "true" : undefined}
      aria-describedby={ariaDescribedBy}
      className={["action", className].filter(Boolean).join(" ")}
      onClick={handleClick}
    >
      {children}
    </button>
  );
};

export default Action;
