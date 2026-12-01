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
  prefix,
  suffix,
  type,
  inputMode,
  autoCapitalize,
  autoCorrect,
  spellCheck,
  autoComplete,
  inputRef,
}: TextFieldProps): JSX.Element => {
  const hintId = `${id}-hint`;
  const controlClassName = [
    "text-field__control",
    prefix ? "text-field__control--prefix" : null,
    suffix ? "text-field__control--suffix" : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="text-field">
      <label htmlFor={id} className="text-field__label">
        {label}
      </label>
      <div className={controlClassName}>
        {prefix ? (
          <span className="text-field__prefix" aria-hidden="true">
            {prefix}
          </span>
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
          aria-describedby={hintId}
          inputMode={inputMode}
          autoCapitalize={autoCapitalize}
          autoCorrect={autoCorrect}
          spellCheck={spellCheck}
          autoComplete={autoComplete}
        />
        {suffix ? (
          <span className="text-field__suffix" aria-hidden="true">
            {suffix}
          </span>
        ) : null}
      </div>
      <p
        id={hintId}
        className={error ? "text-field__hint text-field__hint--error" : "text-field__hint"}
      >
        {error ?? hint}
      </p>
    </div>
  );
};

export default TextField;
