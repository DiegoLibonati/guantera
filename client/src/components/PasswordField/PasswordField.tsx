import { useState } from "react";

import type { JSX } from "react";
import type { PasswordFieldProps } from "@/types/props";

import { texts } from "@/constants/texts";

import "@/components/PasswordField/PasswordField.css";

const PasswordField = ({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint,
  error,
  inputRef,
}: PasswordFieldProps): JSX.Element => {
  const [visible, setVisible] = useState(false);
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ");

  return (
    <div className="password-field">
      <label htmlFor={id} className="password-field__label">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="password-field__hint">
          {hint}
        </p>
      ) : null}
      <div className="password-field__row">
        <input
          id={id}
          type={visible ? "text" : "password"}
          ref={inputRef}
          className="password-field__input"
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          aria-invalid={error ? "true" : undefined}
          aria-describedby={describedBy === "" ? undefined : describedBy}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete={autoComplete}
        />
        <button
          type="button"
          className="action password-field__toggle"
          aria-controls={id}
          onClick={() => {
            setVisible((current) => !current);
          }}
        >
          {visible ? texts.hide : texts.show}
        </button>
      </div>
      {error ? (
        <p id={errorId} className="password-field__error">
          {error}
        </p>
      ) : null}
    </div>
  );
};

export default PasswordField;
