import { useCallback, useLayoutEffect, useRef } from "react";

import type { JSX } from "react";
import type { WorkDoneFieldProps } from "@/types/props";

import { workDoneLimits } from "@/helpers/workDoneLimits";

import { texts } from "@/constants/texts";
import { WORK_DONE_MAX_CHARS, WORK_DONE_MAX_LINES } from "@/constants/vars";

import "@/components/WorkDoneField/WorkDoneField.css";

const WorkDoneField = ({
  id,
  value,
  onChange,
  error,
  textareaRef,
}: WorkDoneFieldProps): JSX.Element => {
  const hintId = `${id}-hint`;
  const ownRef = useRef<HTMLTextAreaElement | null>(null);
  const atMaxChars = workDoneLimits.countWorkDoneCharacters(value) === WORK_DONE_MAX_CHARS;
  const atMaxLines = workDoneLimits.countWorkDoneLines(value) === WORK_DONE_MAX_LINES;
  const line =
    error ??
    (atMaxChars
      ? texts.workDoneMaxChars
      : atMaxLines
        ? texts.workDoneMaxLines
        : texts.workDoneHint);

  const setRefs = useCallback(
    (element: HTMLTextAreaElement | null): void => {
      ownRef.current = element;
      if (typeof textareaRef === "function") textareaRef(element);
      else if (textareaRef) textareaRef.current = element;
    },
    [textareaRef]
  );

  useLayoutEffect(() => {
    const textarea = ownRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    const borders = textarea.offsetHeight - textarea.clientHeight;
    textarea.style.height = `${textarea.scrollHeight + borders}px`;
  }, [value]);

  return (
    <div className="work-done-field">
      <label htmlFor={id} className="work-done-field__label">
        {texts.workDoneLabel}
      </label>
      <textarea
        id={id}
        ref={setRefs}
        rows={3}
        className="work-done-field__textarea"
        value={value}
        onChange={(event) => {
          const inputType =
            event.nativeEvent instanceof InputEvent ? event.nativeEvent.inputType : undefined;
          onChange(workDoneLimits.limitWorkDone(value, event.target.value, inputType));
        }}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={hintId}
      />
      <p
        id={hintId}
        aria-live="polite"
        className={
          error ? "work-done-field__hint work-done-field__hint--error" : "work-done-field__hint"
        }
      >
        {line}
      </p>
    </div>
  );
};

export default WorkDoneField;
