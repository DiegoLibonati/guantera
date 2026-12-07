import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

import type { JSX } from "react";
import type { PasswordFieldProps } from "@/types/props";

import FieldHint from "@/components/FieldHint/FieldHint";
import IconButton from "@/components/IconButton/IconButton";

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
        <IconButton
          id={`${id}-toggle`}
          icon={visible ? EyeOff : Eye}
          label={visible ? texts.hidePassword : texts.showPassword}
          variant="text"
          ariaControls={id}
          className="password-field__toggle"
          onClick={() => {
            setVisible((current) => !current);
          }}
        />
      </div>
      <FieldHint id={hintId} text={error ?? hint} error={Boolean(error)} />
    </div>
  );
};

export default PasswordField;
