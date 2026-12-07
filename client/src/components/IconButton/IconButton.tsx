import { useRef } from "react";

import type { JSX } from "react";
import type { IconButtonProps } from "@/types/props";

import Icon from "@/components/Icon/Icon";
import Tooltip from "@/components/Tooltip/Tooltip";

import "@/components/IconButton/IconButton.css";

const IconButton = ({
  id,
  icon,
  label,
  variant,
  ariaDisabled,
  ariaControls,
  className,
  onClick,
}: IconButtonProps): JSX.Element => {
  const buttonRef = useRef<HTMLButtonElement>(null);

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>): void => {
    if (ariaDisabled === true) {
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
        type="button"
        aria-label={label}
        aria-disabled={ariaDisabled === true ? "true" : undefined}
        aria-controls={ariaControls}
        className={["action", `action--${variant}`, "icon-button", className]
          .filter(Boolean)
          .join(" ")}
        onClick={handleClick}
      >
        <Icon icon={icon} size="control" />
      </button>
      <Tooltip anchorRef={buttonRef} label={label} />
    </>
  );
};

export default IconButton;
