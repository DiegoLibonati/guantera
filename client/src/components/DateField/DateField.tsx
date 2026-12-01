import type { JSX } from "react";
import type { DateFieldProps } from "@/types/props";

import TextField from "@/components/TextField/TextField";

import { useCoarsePointer } from "@/hooks/useCoarsePointer";

import { formatDate } from "@/helpers/formatDate";
import { toIsoDate } from "@/helpers/toIsoDate";

import { texts } from "@/constants/texts";

import "@/components/DateField/DateField.css";

const DateField = ({ id, value, onChange, error, inputRef }: DateFieldProps): JSX.Element => {
  const coarsePointer = useCoarsePointer();
  const hintId = `${id}-hint`;

  if (!coarsePointer) {
    return (
      <TextField
        id={id}
        label={texts.dateLabel}
        hint={texts.dateHint}
        value={value}
        onChange={onChange}
        error={error}
        inputRef={inputRef}
      />
    );
  }

  return (
    <div className="text-field date-field">
      <label htmlFor={id} className="text-field__label">
        {texts.dateLabel}
      </label>
      <div className="text-field__control date-field__control">
        <span
          className="text-field__input date-field__display"
          aria-hidden="true"
          data-invalid={error ? "true" : undefined}
        >
          {value}
        </span>
        <input
          id={id}
          type="date"
          ref={inputRef}
          className="date-field__input"
          value={toIsoDate(value)}
          onChange={(event) => {
            const chosen = event.target.value;
            onChange(chosen === "" ? "" : formatDate(chosen));
          }}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={hintId}
        />
      </div>
      <p
        id={hintId}
        className={error ? "text-field__hint text-field__hint--error" : "text-field__hint"}
      >
        {error ?? texts.dateHint}
      </p>
    </div>
  );
};

export default DateField;
