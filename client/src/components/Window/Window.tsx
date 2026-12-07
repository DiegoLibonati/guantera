import { X } from "lucide-react";
import { useEffect, useId, useRef } from "react";

import type { JSX } from "react";
import type { WindowProps } from "@/types/props";

import IconButton from "@/components/IconButton/IconButton";

import { texts } from "@/constants/texts";

import "@/components/Window/Window.css";

const focusReturnTarget = (ids: readonly string[]): HTMLElement | null => {
  for (const id of ids) {
    const element = document.getElementById(id);
    if (element) return element;
  }
  return document.querySelector<HTMLElement>("h1");
};

const Window = ({
  title,
  initialFocusRef,
  returnFocusIds,
  onClose,
  pending,
  children,
}: WindowProps): JSX.Element => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const returnFocusIdsRef = useRef(returnFocusIds);
  const titleId = useId();

  useEffect(() => {
    returnFocusIdsRef.current = returnFocusIds;
  }, [returnFocusIds]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    initialFocusRef.current?.focus();
    return (): void => {
      focusReturnTarget(returnFocusIdsRef.current)?.focus();
    };
  }, [initialFocusRef]);

  return (
    <dialog
      ref={dialogRef}
      className="window"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (pending !== true) onClose();
      }}
    >
      <div className="window__header">
        <h2 id={titleId} className="window__title">
          {title}
        </h2>
        <IconButton
          id="window-close"
          className="window__close"
          variant="text"
          icon={X}
          label={texts.close}
          ariaDisabled={pending}
          onClick={onClose}
        />
      </div>
      {children}
    </dialog>
  );
};

export default Window;
