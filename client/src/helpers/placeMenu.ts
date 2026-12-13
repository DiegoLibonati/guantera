import type { MenuPlacement } from "@/types/app";

export const placeMenu = (
  anchor: { top: number; right: number; bottom: number; left: number },
  panel: { top: number; right: number; bottom: number; left: number },
  viewport: { width: number; height: number },
  margin: number
): MenuPlacement => {
  const offset = panel.top - anchor.bottom;
  const height = panel.bottom - panel.top;
  const fitsBelow = panel.bottom <= viewport.height - margin;
  const fitsAbove = anchor.top - offset - height >= margin;
  const roomBelow = viewport.height - anchor.bottom;
  const roomAbove = anchor.top;
  const side = fitsBelow || (!fitsAbove && roomBelow >= roomAbove) ? "below" : "above";

  const overRight = panel.right - (viewport.width - margin);
  const towardLeft = overRight > 0 ? -overRight : 0;
  const shift = panel.left + towardLeft < margin ? margin - panel.left : towardLeft;

  return { side, shift };
};
