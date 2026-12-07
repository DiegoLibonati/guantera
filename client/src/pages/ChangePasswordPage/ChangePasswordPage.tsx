import { useRef, useState } from "react";

import type { JSX } from "react";
import type { FieldErrorKey, PasswordChangeErrors } from "@/types/app";

import Action from "@/components/Action/Action";
import AlertMessage from "@/components/AlertMessage/AlertMessage";
import PasswordField from "@/components/PasswordField/PasswordField";
import Window from "@/components/Window/Window";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useNoticeContext } from "@/hooks/useNoticeContext";
import { useRouter } from "@/hooks/useRouter";

import { validatePasswordChange } from "@/helpers/validatePasswordChange";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";
import { PROFILE_PATH } from "@/constants/vars";

import "@/pages/ChangePasswordPage/ChangePasswordPage.css";

type PasswordChangeFieldErrors = Partial<
  Record<"password" | "newPassword", FieldErrorKey | "wrongPassword">
>;

type PasswordChangeAlert = "tooManyAttempts" | "saveError";

const CHANGE_PASSWORD_OPENERS = ["change-password"] as const;

const ChangePasswordPage = (): JSX.Element => {
  const { endSession, setPendingEmail } = useGuanteraContext();
  const { showToast } = useNoticeContext();
  const { goBack } = useRouter();
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [errors, setErrors] = useState<PasswordChangeFieldErrors>({});
  const [alert, setAlert] = useState<PasswordChangeAlert | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const newPasswordRef = useRef<HTMLInputElement>(null);

  const close = (): void => {
    if (pendingRef.current) return;
    goBack(PROFILE_PATH);
  };

  const showErrors = (next: PasswordChangeFieldErrors): void => {
    setErrors(next);
    if (next.password) passwordRef.current?.focus();
    else if (next.newPassword) newPasswordRef.current?.focus();
  };

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pendingRef.current) return;
    setAlert(null);
    const result = validatePasswordChange(password, newPassword);
    if (!result.ok) {
      showErrors(result.errors);
      return;
    }
    setErrors({});
    pendingRef.current = true;
    setPending(true);
    const response = await AccountService.changePassword(
      result.value.password,
      result.value.newPassword
    );
    pendingRef.current = false;
    setPending(false);
    if (response.ok) {
      setPendingEmail(null);
      showToast("passwordChanged");
      goBack(PROFILE_PATH);
      return;
    }
    if (response.kind === "http") {
      const { code, fields } = response.body;
      if (code === "invalidFields" && fields) {
        const next: PasswordChangeErrors = {};
        if (fields.password) next.password = fields.password;
        if (fields.newPassword) next.newPassword = fields.newPassword;
        showErrors(next);
        return;
      }
      if (code === "wrongPassword") {
        showErrors({ password: "wrongPassword" });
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
      title={texts.changePassword}
      initialFocusRef={passwordRef}
      returnFocusIds={CHANGE_PASSWORD_OPENERS}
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
        <PasswordField
          id="change-password-current"
          label={texts.currentPasswordLabel}
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          error={errors.password ? texts[errors.password] : undefined}
          inputRef={passwordRef}
        />
        <PasswordField
          id="change-password-new"
          label={texts.newPasswordLabel}
          value={newPassword}
          onChange={setNewPassword}
          autoComplete="new-password"
          hint={texts.passwordHint}
          error={errors.newPassword ? texts[errors.newPassword] : undefined}
          inputRef={newPasswordRef}
        />
        {alert ? <AlertMessage role="alert" className="window__alert" text={texts[alert]} /> : null}
        <div className="window__actions">
          <Action
            id="change-password-submit"
            variant="primary"
            type="submit"
            pending={pending}
            pendingLabel={texts.saving}
          >
            {texts.save}
          </Action>
          <Action
            id="change-password-cancel"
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

export default ChangePasswordPage;
