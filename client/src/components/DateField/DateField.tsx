import { Calendar } from "lucide-react";

import type { JSX } from "react";
import type { DateFieldProps } from "@/types/props";

import FieldHint from "@/components/FieldHint/FieldHint";
import Icon from "@/components/Icon/Icon";
import TextField from "@/components/TextField/TextField";

import { useMediaQuery } from "@/hooks/useMediaQuery";

import { formatDate } from "@/helpers/formatDate";
import { toIsoDate } from "@/helpers/toIsoDate";

import { texts } from "@/constants/texts";
import { COARSE_POINTER_QUERY } from "@/constants/vars";

import "@/components/DateField/DateField.css";

const DateField = ({ id, value, onChange, error, inputRef }: DateFieldProps): JSX.Element => {
  const coarsePointer = useMediaQuery(COARSE_POINTER_QUERY);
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
        icon={Calendar}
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
        <Icon icon={Calendar} size="control" className="date-field__icon" />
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
      <FieldHint id={hintId} text={error ?? texts.dateHint} error={Boolean(error)} />
    </div>
  );
};

export default DateField;
