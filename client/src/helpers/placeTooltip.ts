import type { TooltipPlacement } from "@/types/app";

export const placeTooltip = (
  anchor: { top: number; right: number; bottom: number; left: number },
  size: { width: number; height: number },
  viewport: { width: number; height: number },
  margin: number
): TooltipPlacement => {
  const below = anchor.bottom + size.height <= viewport.height - margin;
  const centered = (anchor.left + anchor.right) / 2 - size.width / 2;
  const left = Math.max(margin, Math.min(centered, viewport.width - size.width - margin));

  return {
    top: below ? anchor.bottom : anchor.top - size.height,
    left,
    side: below ? "below" : "above",
  };
};
