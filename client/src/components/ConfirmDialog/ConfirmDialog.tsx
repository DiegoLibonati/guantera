import { TriangleAlert } from "lucide-react";
import { useEffect, useRef } from "react";

import type { JSX } from "react";
import type { ConfirmDialogProps } from "@/types/props";

import Action from "@/components/Action/Action";
import Icon from "@/components/Icon/Icon";

import { useConfirmHistory } from "@/hooks/useConfirmHistory";

import { texts } from "@/constants/texts";

import "@/components/ConfirmDialog/ConfirmDialog.css";

const ConfirmDialog = ({
  id,
  open,
  title,
  text,
  confirmLabel,
  onConfirm,
  onCancel,
  pending,
}: ConfirmDialogProps): JSX.Element => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pendingRef = useRef(pending === true);
  const { release } = useConfirmHistory(open, () => {
    if (!pendingRef.current) onCancel();
  });

  useEffect(() => {
    pendingRef.current = pending === true;
  }, [pending]);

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

  const cancel = async (): Promise<void> => {
    if (pendingRef.current) return;
    await release();
    onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      id={id}
      className="confirm-dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onCancel={(event) => {
        event.preventDefault();
        void cancel();
      }}
    >
      <div className="confirm-dialog__header">
        <Icon icon={TriangleAlert} size="state" className="confirm-dialog__icon" />
        <h2 id={`${id}-title`} className="confirm-dialog__title">
          {title}
        </h2>
        <p id={`${id}-text`} className="confirm-dialog__text">
          {text}
        </p>
      </div>
      <div className="confirm-dialog__actions">
        <Action
          id={`${id}-confirm`}
          variant="danger"
          pending={pending}
          pendingLabel={texts.deleting}
          onClick={() => {
            onConfirm(release);
          }}
        >
          {confirmLabel}
        </Action>
        <Action
          id={`${id}-cancel`}
          variant="secondary"
          ariaDisabled={pending}
          onClick={() => {
            void cancel();
          }}
        >
          {texts.cancel}
        </Action>
      </div>
    </dialog>
  );
};

export default ConfirmDialog;
