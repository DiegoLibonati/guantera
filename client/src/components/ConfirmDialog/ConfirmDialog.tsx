import { useEffect, useRef } from "react";

import type { JSX } from "react";
import type { ConfirmDialogProps } from "@/types/props";

import Action from "@/components/Action/Action";

import { texts } from "@/constants/texts";

import "@/components/ConfirmDialog/ConfirmDialog.css";

const ConfirmDialog = ({
  id,
  open,
  question,
  onConfirm,
  onCancel,
  pending,
}: ConfirmDialogProps): JSX.Element => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      dialog.querySelector<HTMLButtonElement>(`#${id}-cancel`)?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, id]);

  return (
    <dialog
      ref={dialogRef}
      id={id}
      className="confirm-dialog"
      aria-labelledby={`${id}-question`}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onCancel();
      }}
    >
      <p id={`${id}-question`} className="confirm-dialog__question">
        {question}
      </p>
      <div className="confirm-dialog__actions">
        <Action
          id={`${id}-confirm`}
          pending={pending}
          pendingLabel={texts.deleting}
          onClick={onConfirm}
        >
          {texts.delete}
        </Action>
        <Action id={`${id}-cancel`} ariaDisabled={pending} onClick={onCancel}>
          {texts.cancel}
        </Action>
      </div>
    </dialog>
  );
};

export default ConfirmDialog;
