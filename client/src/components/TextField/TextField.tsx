import type { JSX } from "react";
import type { TextFieldProps } from "@/types/props";

import "@/components/TextField/TextField.css";

const TextField = ({
  id,
  label,
  value,
  onChange,
  hint,
  error,
  type,
  inputMode,
  autoCapitalize,
  autoCorrect,
  spellCheck,
  autoComplete,
  inputRef,
}: TextFieldProps): JSX.Element => {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ");

  return (
    <div className="text-field">
      <label htmlFor={id} className="text-field__label">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-field__hint">
          {hint}
        </p>
      ) : null}
      <input
        id={id}
        type={type ?? "text"}
        ref={inputRef}
        className="text-field__input"
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        aria-invalid={error ? "true" : undefined}
        aria-describedby={describedBy === "" ? undefined : describedBy}
        inputMode={inputMode}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        spellCheck={spellCheck}
        autoComplete={autoComplete}
      />
      {error ? (
        <p id={errorId} className="text-field__error">
          {error}
        </p>
      ) : null}
    </div>
  );
};

export default TextField;
