import { useLayoutEffect, useState } from "react";

import type { JSX } from "react";
import type { TooltipPlacement } from "@/types/app";
import type { TooltipProps } from "@/types/props";

import { useTooltip } from "@/hooks/useTooltip";

import { placeTooltip } from "@/helpers/placeTooltip";

import { TOOLTIP_VIEWPORT_MARGIN_REM } from "@/constants/vars";

import "@/components/Tooltip/Tooltip.css";

const Tooltip = ({ anchorRef, label, disabled }: TooltipProps): JSX.Element | null => {
  const { open, tooltipRef, onPointerEnter, onPointerLeave } = useTooltip(
    anchorRef,
    disabled === true
  );
  const [side, setSide] = useState<TooltipPlacement["side"]>("below");

  useLayoutEffect(() => {
    if (open) tooltipRef.current?.showPopover();
  }, [open, tooltipRef]);

  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = (): void => {
      const tooltip = tooltipRef.current;
      const anchor = anchorRef.current;
      if (!tooltip || !anchor) return;
      tooltip.style.top = "0px";
      tooltip.style.left = "0px";
      const { width, height } = tooltip.getBoundingClientRect();
      const { clientWidth, clientHeight } = document.documentElement;
      const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
      const placement = placeTooltip(
        anchor.getBoundingClientRect(),
        { width, height },
        { width: clientWidth, height: clientHeight },
        TOOLTIP_VIEWPORT_MARGIN_REM * rootFontSize
      );
      tooltip.style.top = `${placement.top}px`;
      tooltip.style.left = `${placement.left}px`;
      setSide(placement.side);
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { capture: true, passive: true });
    return (): void => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, { capture: true });
    };
  }, [open, label, anchorRef, tooltipRef]);

  if (!open) return null;

  return (
    <span
      ref={tooltipRef}
      popover="manual"
      aria-hidden="true"
      className={`tooltip tooltip--${side}`}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      <span className="tooltip__bubble">{label}</span>
    </span>
  );
};

export default Tooltip;
