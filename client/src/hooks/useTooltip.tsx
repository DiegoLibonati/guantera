import { useCallback, useEffect, useRef, useState } from "react";

import type { PointerEvent as ReactPointerEvent, RefObject } from "react";
import type { UseTooltip } from "@/types/hooks";

import { HOVER_QUERY, TOOLTIP_DELAY_MS } from "@/constants/vars";

const isWithin = (container: Element | null, target: EventTarget | null): boolean =>
  container !== null && target instanceof Node && container.contains(target);

export const useTooltip = (
  anchorRef: RefObject<HTMLElement | null>,
  disabled: boolean
): UseTooltip => {
  const [open, setOpen] = useState(false);
  const tooltipRef = useRef<HTMLSpanElement>(null);
  const openRef = useRef(false);
  const disabledRef = useRef(disabled);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdRef = useRef({ anchor: false, tooltip: false, focus: false, pressed: false });

  const clearTimer = useCallback((): void => {
    if (timerRef.current === null) return;
    clearTimeout(timerRef.current);
    timerRef.current = null;
  }, []);

  const show = useCallback((): void => {
    openRef.current = true;
    setOpen(true);
  }, []);

  const hide = useCallback((): void => {
    clearTimer();
    holdRef.current.tooltip = false;
    openRef.current = false;
    setOpen(false);
  }, [clearTimer]);

  const hideUnlessHeld = useCallback((): void => {
    const hold = holdRef.current;
    if (!hold.anchor && !hold.tooltip && !hold.focus) hide();
  }, [hide]);

  useEffect(() => {
    disabledRef.current = disabled;
    if (disabled) hide();
  }, [disabled, hide]);

  useEffect(() => {
    const anchor = anchorRef.current;
    if (!anchor) return undefined;
    const hold = holdRef.current;
    const canShow = (): boolean => !disabledRef.current && window.matchMedia(HOVER_QUERY).matches;

    const handlePointerEnter = (event: PointerEvent): void => {
      if (event.pointerType !== "mouse") return;
      hold.anchor = true;
      if (openRef.current || hold.pressed || timerRef.current !== null || !canShow()) return;
      timerRef.current = setTimeout(() => {
        timerRef.current = null;
        show();
      }, TOOLTIP_DELAY_MS);
    };

    const handlePointerLeave = (): void => {
      hold.anchor = false;
      hold.pressed = false;
      clearTimer();
      hideUnlessHeld();
    };

    const handlePointerDown = (): void => {
      hold.pressed = true;
      hold.focus = false;
      hide();
    };

    const handleFocus = (): void => {
      if (!anchor.matches(":focus-visible") || !canShow()) return;
      hold.focus = true;
      clearTimer();
      show();
    };

    const handleBlur = (): void => {
      hold.focus = false;
      hideUnlessHeld();
    };

    anchor.addEventListener("pointerenter", handlePointerEnter);
    anchor.addEventListener("pointerleave", handlePointerLeave);
    anchor.addEventListener("pointerdown", handlePointerDown);
    anchor.addEventListener("focus", handleFocus);
    anchor.addEventListener("blur", handleBlur);
    return (): void => {
      anchor.removeEventListener("pointerenter", handlePointerEnter);
      anchor.removeEventListener("pointerleave", handlePointerLeave);
      anchor.removeEventListener("pointerdown", handlePointerDown);
      anchor.removeEventListener("focus", handleFocus);
      anchor.removeEventListener("blur", handleBlur);
      clearTimer();
    };
  }, [anchorRef, clearTimer, show, hide, hideUnlessHeld]);

  useEffect(() => {
    if (!open) return undefined;
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== "Escape") return;
      const hold = holdRef.current;
      hold.focus = false;
      hold.pressed = hold.anchor;
      hide();
    };
    document.addEventListener("keydown", handleKeyDown);
    return (): void => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, hide]);

  const onPointerEnter = useCallback((): void => {
    holdRef.current.tooltip = true;
  }, []);

  const onPointerLeave = useCallback(
    (event: ReactPointerEvent<HTMLSpanElement>): void => {
      const hold = holdRef.current;
      hold.tooltip = false;
      if (isWithin(anchorRef.current, event.relatedTarget)) {
        hold.anchor = true;
        return;
      }
      hideUnlessHeld();
    },
    [anchorRef, hideUnlessHeld]
  );

  return { open: open && !disabled, tooltipRef, onPointerEnter, onPointerLeave };
};
