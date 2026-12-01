import { useEffect, useId, useRef } from "react";

import type { JSX } from "react";
import type { WindowProps } from "@/types/props";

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
        onClose();
      }}
    >
      <h2 id={titleId} className="window__title">
        {title}
      </h2>
      {children}
    </dialog>
  );
};

export default Window;
