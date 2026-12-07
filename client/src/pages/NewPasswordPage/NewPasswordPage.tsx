import { Link2Off, WifiOff } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import type { JSX } from "react";
import type { FieldErrorKey, RouteState } from "@/types/app";

import Action from "@/components/Action/Action";
import AlertMessage from "@/components/AlertMessage/AlertMessage";
import AuthCard from "@/components/AuthCard/AuthCard";
import PasswordField from "@/components/PasswordField/PasswordField";
import StateCard from "@/components/StateCard/StateCard";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { validatePassword } from "@/helpers/validatePassword";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";

import "@/pages/NewPasswordPage/NewPasswordPage.css";

type LinkStatus = "checking" | "form" | "expired" | "checkError";

const NewPasswordPage = (): JSX.Element => {
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const { endSession } = useGuanteraContext();
  const [status, setStatus] = useState<LinkStatus>("checking");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<FieldErrorKey | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const checkedTokenRef = useRef<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status !== "checking") headingRef.current?.focus();
  }, [status]);

  const check = useCallback(async (): Promise<void> => {
    setStatus("checking");
    setPassword("");
    setError(null);
    setSaveError(false);
    const result = await AccountService.checkPasswordReset(token);
    if (result.ok) setStatus("form");
    else setStatus(result.kind === "http" ? "expired" : "checkError");
  }, [token]);

  useEffect(() => {
    if (checkedTokenRef.current === token) return;
    checkedTokenRef.current = token;
    void check();
  }, [check, token]);

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pendingRef.current) return;
    setSaveError(false);
    const result = validatePassword(password, "new");
    if (!result.ok) {
      setError(result.error);
      passwordRef.current?.focus();
      return;
    }
    setError(null);
    pendingRef.current = true;
    setPending(true);
    const response = await AccountService.resetPassword(token, result.value);
    pendingRef.current = false;
    setPending(false);
    if (response.ok) {
      endSession("passwordReset");
      const state: RouteState = { notice: "passwordReset" };
      void navigate("/iniciar-sesion", { replace: true, state });
      return;
    }
    if (response.kind === "http") {
      const { code, fields } = response.body;
      if (code === "linkExpired" || code === "invalidPayload") {
        setStatus("expired");
        return;
      }
      if (code === "invalidFields" && fields?.password) {
        setError(fields.password);
        passwordRef.current?.focus();
        return;
      }
    }
    setSaveError(true);
  };

  if (status === "checking") return <AuthCard title={texts.newPasswordTitle} loading />;

  if (status === "expired") {
    return (
      <AuthCard
        title={texts.linkExpiredTitle}
        icon={Link2Off}
        text={texts.resetLinkExpired}
        headingRef={headingRef}
      >
        <div className="new-password-page__actions">
          <Link to="/recuperar-contrasena" replace className="action action--primary">
            {texts.requestNewLink}
          </Link>
        </div>
      </AuthCard>
    );
  }

  if (status === "checkError") {
    return (
      <AuthCard title={texts.newPasswordTitle} headingRef={headingRef}>
        <StateCard
          icon={WifiOff}
          title={texts.loadErrorTitle}
          text={texts.loadErrorText}
          action={
            <Action
              variant="secondary"
              id="new-password-retry"
              onClick={() => {
                void check();
              }}
            >
              {texts.retry}
            </Action>
          }
        />
      </AuthCard>
    );
  }

  return (
    <AuthCard title={texts.newPasswordTitle} headingRef={headingRef}>
      <form
        noValidate
        className="new-password-page__form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <PasswordField
          id="new-password"
          label={texts.newPasswordLabel}
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          hint={texts.passwordHint}
          error={error ? texts[error] : undefined}
          inputRef={passwordRef}
        />
        <div className="new-password-page__actions">
          <Action
            variant="primary"
            id="new-password-save"
            type="submit"
            pending={pending}
            pendingLabel={texts.saving}
          >
            {texts.savePassword}
          </Action>
        </div>
        <div role="alert" className="new-password-page__alert live-region">
          {saveError ? <AlertMessage text={texts.saveError} /> : null}
        </div>
      </form>
    </AuthCard>
  );
};

export default NewPasswordPage;
