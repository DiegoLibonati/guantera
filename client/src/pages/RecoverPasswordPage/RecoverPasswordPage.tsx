import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";

import type { JSX } from "react";
import type { FieldErrorKey } from "@/types/app";

import Action from "@/components/Action/Action";
import TextField from "@/components/TextField/TextField";

import { validateEmail } from "@/helpers/validateEmail";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";

import "@/pages/RecoverPasswordPage/RecoverPasswordPage.css";

type RecoverOutcome = "requested" | "saveError";

const RecoverPasswordPage = (): JSX.Element => {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<FieldErrorKey | null>(null);
  const [outcome, setOutcome] = useState<RecoverOutcome | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pendingRef.current) return;
    setOutcome(null);
    const result = validateEmail(email);
    if (!result.ok) {
      setError(result.error);
      emailRef.current?.focus();
      return;
    }
    setError(null);
    pendingRef.current = true;
    setPending(true);
    const response = await AccountService.requestPasswordReset(result.value);
    pendingRef.current = false;
    setPending(false);
    if (response.ok) {
      setOutcome("requested");
      return;
    }
    if (response.kind === "http" && response.body.code === "invalidFields") {
      const field = response.body.fields?.email;
      if (field) {
        setError(field);
        emailRef.current?.focus();
        return;
      }
    }
    setOutcome("saveError");
  };

  return (
    <main className="recover-password-page">
      <h1 ref={headingRef} tabIndex={-1} className="recover-password-page__title">
        {texts.recoverTitle}
      </h1>
      <form
        noValidate
        className="recover-password-page__form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <TextField
          id="recover-email"
          label={texts.emailLabel}
          type="email"
          value={email}
          onChange={setEmail}
          error={error ? texts[error] : undefined}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputRef={emailRef}
        />
        <div className="recover-password-page__actions">
          <Action id="recover-submit" type="submit" pending={pending} pendingLabel={texts.sending}>
            {texts.sendLink}
          </Action>
        </div>
        <p role="status">{outcome === "requested" ? texts.resetRequested : null}</p>
        <div role="alert" className="recover-password-page__alert">
          {outcome === "saveError" ? texts.saveError : null}
        </div>
      </form>
      <div className="recover-password-page__links">
        <Link to="/iniciar-sesion">{texts.backToLogin}</Link>
      </div>
    </main>
  );
};

export default RecoverPasswordPage;
