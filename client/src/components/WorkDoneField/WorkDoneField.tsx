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
  const limitId = `${id}-limit`;
  const errorId = error ? `${id}-error` : undefined;
  const atMaxChars = workDoneLimits.countWorkDoneCharacters(value) === WORK_DONE_MAX_CHARS;
  const atMaxLines = workDoneLimits.countWorkDoneLines(value) === WORK_DONE_MAX_LINES;

  return (
    <div className="work-done-field">
      <label htmlFor={id} className="work-done-field__label">
        {texts.workDoneLabel}
      </label>
      <textarea
        id={id}
        ref={textareaRef}
        className="work-done-field__textarea"
        value={value}
        onChange={(event) => {
          const inputType =
            event.nativeEvent instanceof InputEvent ? event.nativeEvent.inputType : undefined;
          onChange(workDoneLimits.limitWorkDone(value, event.target.value, inputType));
        }}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={[limitId, errorId].filter(Boolean).join(" ")}
      />
      <p id={limitId} aria-live="polite" className="work-done-field__limit">
        {atMaxChars ? <span>{texts.workDoneMaxChars}</span> : null}
        {atMaxChars && atMaxLines ? " " : null}
        {atMaxLines ? <span>{texts.workDoneMaxLines}</span> : null}
      </p>
      {error ? (
        <p id={errorId} className="work-done-field__error">
          {error}
        </p>
      ) : null}
    </div>
  );
};

export default WorkDoneField;
