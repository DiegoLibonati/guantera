import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { KeyboardEvent } from "react";
import type { UseMenuButton } from "@/types/hooks";

import { useConfirmHistory } from "@/hooks/useConfirmHistory";

const MENU_ITEM = '[role="menuitem"]';

const OUTSIDE_CONTROL = "a[href], button, label, input, select, textarea";

const STEPS: Partial<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

export const useMenuButton = (): UseMenuButton => {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback((): void => {
    setOpen(false);
  }, []);

  const { release } = useConfirmHistory(open, close);

  const closeAndRelease = useCallback((): Promise<void> => {
    setOpen(false);
    return release();
  }, [release]);

  useEffect(() => {
    if (open) panelRef.current?.querySelector<HTMLElement>(MENU_ITEM)?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutsideClick = (event: globalThis.MouseEvent): void => {
      const { target } = event;
      if (!(target instanceof Element)) return;
      if (panelRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      event.preventDefault();
      event.stopPropagation();
      const control = target.closest<HTMLElement>(OUTSIDE_CONTROL);
      setOpen(false);
      void release().then(() => {
        if (control?.isConnected) control.click();
      });
    };
    document.addEventListener("click", handleOutsideClick, true);
    return (): void => {
      document.removeEventListener("click", handleOutsideClick, true);
    };
  }, [open, release]);

  const toggle = (): void => {
    if (open) void closeAndRelease();
    else setOpen(true);
  };

  const moveFocus = (step: number): void => {
    const items = Array.from(panelRef.current?.querySelectorAll<HTMLElement>(MENU_ITEM) ?? []);
    const current = items.findIndex((item) => item === document.activeElement);
    const next = current === -1 ? 0 : (current + step + items.length) % items.length;
    items[next]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLElement>): void => {
    if (!open) return;
    const step = STEPS[event.key];
    if (step !== undefined) {
      event.preventDefault();
      moveFocus(step);
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      void closeAndRelease();
      buttonRef.current?.focus();
      return;
    }
    if (event.key === "Tab") {
      flushSync(() => {
        setOpen(false);
      });
      buttonRef.current?.focus();
      void release();
    }
  };

  const chooseItem = (action: () => void): void => {
    buttonRef.current?.focus();
    void closeAndRelease().then(action);
  };

  return {
    open,
    buttonRef,
    panelRef,
    toggle,
    handleKeyDown,
    chooseItem,
  };
};
