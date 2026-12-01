import { useState } from "react";

import type { JSX } from "react";
import type { PasswordFieldProps } from "@/types/props";

import Action from "@/components/Action/Action";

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
  const hintId = `${id}-hint`;

  return (
    <div className="password-field">
      <label htmlFor={id} className="password-field__label">
        {label}
      </label>
      <div className="password-field__control">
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
          aria-describedby={hintId}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete={autoComplete}
        />
        <Action
          id={`${id}-toggle`}
          variant="text"
          ariaControls={id}
          className="password-field__toggle"
          onClick={() => {
            setVisible((current) => !current);
          }}
        >
          {visible ? texts.hide : texts.show}
        </Action>
      </div>
      <p
        id={hintId}
        className={
          error ? "password-field__hint password-field__hint--error" : "password-field__hint"
        }
      >
        {error ?? hint}
      </p>
    </div>
  );
};

export default PasswordField;
