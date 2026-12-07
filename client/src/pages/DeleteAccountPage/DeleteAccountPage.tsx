import { useRef, useState } from "react";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import AlertMessage from "@/components/AlertMessage/AlertMessage";
import PasswordField from "@/components/PasswordField/PasswordField";
import Window from "@/components/Window/Window";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useRouter } from "@/hooks/useRouter";

import { validatePassword } from "@/helpers/validatePassword";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";
import { PROFILE_PATH } from "@/constants/vars";

import "@/pages/DeleteAccountPage/DeleteAccountPage.css";

type PasswordError = "passwordRequired" | "wrongPassword";

type DeleteAlert = "tooManyAttempts" | "saveError";

const DELETE_ACCOUNT_OPENERS = ["delete-account"] as const;

const DeleteAccountPage = (): JSX.Element => {
  const { endSession } = useGuanteraContext();
  const { goBack } = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<PasswordError | null>(null);
  const [alert, setAlert] = useState<DeleteAlert | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const passwordRef = useRef<HTMLInputElement>(null);

  const close = (): void => {
    if (pendingRef.current) return;
    goBack(PROFILE_PATH);
  };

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
    <Window
      title={texts.deleteAccountTitle}
      initialFocusRef={passwordRef}
      returnFocusIds={DELETE_ACCOUNT_OPENERS}
      onClose={close}
      pending={pending}
    >
      <p className="window__text">
        {texts.deleteAccountText} <strong>{texts.cannotUndo}</strong>{" "}
        {texts.deleteAccountCopyAdvice}
      </p>
      <form
        noValidate
        className="window__form"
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
        {alert ? <AlertMessage role="alert" className="window__alert" text={texts[alert]} /> : null}
        <div className="window__actions">
          <Action
            id="delete-account-confirm"
            variant="danger"
            type="submit"
            pending={pending}
            pendingLabel={texts.deleting}
          >
            {texts.deleteAccount}
          </Action>
          <Action
            id="delete-account-cancel"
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

export default DeleteAccountPage;
