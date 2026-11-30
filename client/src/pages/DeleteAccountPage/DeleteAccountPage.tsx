import { useEffect, useRef, useState } from "react";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import PasswordField from "@/components/PasswordField/PasswordField";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useRouter } from "@/hooks/useRouter";

import { validatePassword } from "@/helpers/validatePassword";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";

import "@/pages/DeleteAccountPage/DeleteAccountPage.css";

type PasswordError = "passwordRequired" | "wrongPassword";

type DeleteAlert = "tooManyAttempts" | "saveError";

const DeleteAccountPage = (): JSX.Element => {
  const { endSession } = useGuanteraContext();
  const { goBack } = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<PasswordError | null>(null);
  const [alert, setAlert] = useState<DeleteAlert | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const showError = (next: PasswordError): void => {
    setError(next);
    passwordRef.current?.focus();
  };

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pendingRef.current) return;
    setAlert(null);
    const result = validatePassword(password, "current");
    if (!result.ok) {
      showError("passwordRequired");
      return;
    }
    setError(null);
    pendingRef.current = true;
    setPending(true);
    const response = await AccountService.deleteAccount(result.value);
    pendingRef.current = false;
    setPending(false);
    if (response.ok) {
      endSession("accountDeleted");
      return;
    }
    if (response.kind === "http") {
      const { code } = response.body;
      if (code === "wrongPassword") {
        showError("wrongPassword");
        return;
      }
      if (code === "invalidFields") {
        showError("passwordRequired");
        return;
      }
      if (code === "tooManyAttempts") {
        setAlert("tooManyAttempts");
        return;
      }
      if (code === "sessionClosed" || code === "noSession") {
        endSession(code === "sessionClosed" ? "sessionClosed" : null);
        return;
      }
    }
    setAlert("saveError");
  };

  return (
    <main className="delete-account-page">
      <h1 ref={headingRef} tabIndex={-1} className="delete-account-page__title">
        {texts.deleteAccountTitle}
      </h1>
      <p>{texts.deleteAccountQuestion}</p>
      <form
        noValidate
        className="delete-account-page__form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <PasswordField
          id="delete-account-password"
          label={texts.passwordLabel}
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          error={error ? texts[error] : undefined}
          inputRef={passwordRef}
        />
        <div className="delete-account-page__actions">
          <Action
            id="delete-account-confirm"
            type="submit"
            pending={pending}
            pendingLabel={texts.deleting}
          >
            {texts.deleteAccount}
          </Action>
          <Action
            id="delete-account-cancel"
            ariaDisabled={pending}
            onClick={() => {
              goBack();
            }}
          >
            {texts.cancel}
          </Action>
        </div>
        <div role="alert" className="delete-account-page__alert">
          {alert ? texts[alert] : null}
        </div>
      </form>
    </main>
  );
};

export default DeleteAccountPage;
