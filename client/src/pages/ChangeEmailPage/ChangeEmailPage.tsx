import { useRef, useState } from "react";

import type { JSX } from "react";
import type { EmailChangeErrors, FieldErrorKey } from "@/types/app";

import Action from "@/components/Action/Action";
import AlertMessage from "@/components/AlertMessage/AlertMessage";
import PasswordField from "@/components/PasswordField/PasswordField";
import TextField from "@/components/TextField/TextField";
import Window from "@/components/Window/Window";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useRouter } from "@/hooks/useRouter";

import { validateEmailChange } from "@/helpers/validateEmailChange";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";
import { PROFILE_PATH } from "@/constants/vars";

import "@/pages/ChangeEmailPage/ChangeEmailPage.css";

interface EmailChangeFieldErrors {
  email?: FieldErrorKey | "emailTaken";
  password?: FieldErrorKey | "wrongPassword";
}

type EmailChangeAlert = "tooManyAttempts" | "emailRateLimited" | "saveError";

const CHANGE_EMAIL_OPENERS = ["change-email"] as const;

const SERVER_ERROR_STATUS = 500;

const ChangeEmailPage = (): JSX.Element => {
  const { email: accountEmail, endSession, enterProfile, setPendingEmail } = useGuanteraContext();
  const { goBack } = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<EmailChangeFieldErrors>({});
  const [alert, setAlert] = useState<EmailChangeAlert | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const close = (): void => {
    if (pendingRef.current) return;
    goBack(PROFILE_PATH);
  };

  const showErrors = (next: EmailChangeFieldErrors): void => {
    setErrors(next);
    if (next.email) emailRef.current?.focus();
    else if (next.password) passwordRef.current?.focus();
  };

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pendingRef.current) return;
    setAlert(null);
    const result = validateEmailChange(email, password, accountEmail ?? "");
    if (!result.ok) {
      showErrors(result.errors);
      return;
    }
    setErrors({});
    pendingRef.current = true;
    setPending(true);
    const response = await AccountService.requestEmailChange(
      result.value.email,
      result.value.password
    );
    pendingRef.current = false;
    setPending(false);
    if (response.ok) {
      setPendingEmail(response.data.pendingEmail);
      goBack(PROFILE_PATH);
      return;
    }
    if (response.kind === "http" && response.status < SERVER_ERROR_STATUS) {
      const { code, fields } = response.body;
      if (code === "invalidFields" && fields) {
        const next: EmailChangeErrors = {};
        if (fields.email) next.email = fields.email;
        if (fields.password) next.password = fields.password;
        showErrors(next);
        return;
      }
      if (code === "wrongPassword") {
        showErrors({ password: "wrongPassword" });
        return;
      }
      if (code === "emailTaken") {
        showErrors({ email: "emailTaken" });
        return;
      }
      if (code === "tooManyAttempts" || code === "emailRateLimited") {
        setAlert(code);
        return;
      }
      if (code === "sessionClosed" || code === "noSession") {
        endSession(code === "sessionClosed" ? "sessionClosed" : null);
        return;
      }
      setAlert("saveError");
      return;
    }
    setAlert("saveError");
    void enterProfile();
  };

  return (
    <Window
      title={texts.changeEmail}
      initialFocusRef={emailRef}
      returnFocusIds={CHANGE_EMAIL_OPENERS}
      onClose={close}
      pending={pending}
    >
      <form
        noValidate
        className="window__form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <TextField
          id="change-email-email"
          label={texts.newEmailLabel}
          value={email}
          onChange={setEmail}
          type="text"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="email"
          error={errors.email ? texts[errors.email] : undefined}
          inputRef={emailRef}
        />
        <PasswordField
          id="change-email-password"
          label={texts.currentPasswordLabel}
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          error={errors.password ? texts[errors.password] : undefined}
          inputRef={passwordRef}
        />
        {alert ? <AlertMessage role="alert" className="window__alert" text={texts[alert]} /> : null}
        <div className="window__actions">
          <Action
            id="change-email-submit"
            variant="primary"
            type="submit"
            pending={pending}
            pendingLabel={texts.sending}
          >
            {texts.sendLink}
          </Action>
          <Action
            id="change-email-cancel"
            variant="secondary"
            ariaDisabled={pending}
            onClick={close}
          >
            {texts.cancel}
          </Action>
        </div>
      </form>
    </Window>
  );
};

export default ChangeEmailPage;
