import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";

import type { JSX } from "react";
import type { FieldErrorKey, RouteState } from "@/types/app";

import Action from "@/components/Action/Action";
import AlertMessage from "@/components/AlertMessage/AlertMessage";
import AuthCard from "@/components/AuthCard/AuthCard";
import PasswordField from "@/components/PasswordField/PasswordField";
import TextField from "@/components/TextField/TextField";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { validateEmail } from "@/helpers/validateEmail";
import { validatePassword } from "@/helpers/validatePassword";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";

import "@/pages/LoginPage/LoginPage.css";

type LoginErrors = Partial<Record<"email" | "password", FieldErrorKey>>;

type LoginAlert = "invalidCredentials" | "tooManyAttempts" | "saveError";

const LoginPage = (): JSX.Element => {
  const location = useLocation();
  const navigate = useNavigate();
  const { reload } = useGuanteraContext();
  const notice = (location.state as RouteState | null)?.notice;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<LoginErrors>({});
  const [alert, setAlert] = useState<LoginAlert | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const showErrors = (next: LoginErrors): void => {
    setErrors(next);
    if (next.email) emailRef.current?.focus();
    else if (next.password) passwordRef.current?.focus();
  };

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pendingRef.current) return;
    setAlert(null);
    const emailResult = validateEmail(email);
    const passwordResult = validatePassword(password, "current");
    if (!emailResult.ok || !passwordResult.ok) {
      showErrors({
        ...(emailResult.ok ? {} : { email: emailResult.error }),
        ...(passwordResult.ok ? {} : { password: passwordResult.error }),
      });
      return;
    }
    setErrors({});
    pendingRef.current = true;
    setPending(true);
    const result = await AccountService.login(emailResult.value, passwordResult.value);
    pendingRef.current = false;
    setPending(false);
    if (result.ok) {
      await reload();
      void navigate("/", { replace: true });
      return;
    }
    if (result.kind === "http") {
      const { code, fields } = result.body;
      if (code === "invalidCredentials" || code === "tooManyAttempts") {
        setAlert(code);
        return;
      }
      if (code === "emailNotConfirmed") {
        const state: RouteState = {
          email: result.body.email ?? emailResult.value,
          confirm: "pending",
        };
        void navigate("/confirma-tu-email", { state });
        return;
      }
      if (code === "invalidFields" && fields) {
        showErrors(fields);
        return;
      }
    }
    setAlert("saveError");
  };

  const errorText = (field: keyof LoginErrors): string | undefined => {
    const key = errors[field];
    return key ? texts[key] : undefined;
  };

  return (
    <AuthCard title={texts.loginTitle} headingRef={headingRef}>
      {notice === "sessionClosed" ? (
        <AlertMessage
          role="alert"
          className="login-page__notice login-page__notice--error"
          text={texts.sessionClosed}
        />
      ) : null}
      {notice === "passwordReset" || notice === "accountDeleted" ? (
        <p role="status" className="login-page__notice">
          {texts[notice]}
        </p>
      ) : null}
      <form
        noValidate
        className="login-page__form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <TextField
          id="login-email"
          label={texts.emailLabel}
          type="text"
          inputMode="email"
          value={email}
          onChange={setEmail}
          error={errorText("email")}
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputRef={emailRef}
        />
        <PasswordField
          id="login-password"
          label={texts.passwordLabel}
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          error={errorText("password")}
          inputRef={passwordRef}
        />
        <div className="login-page__actions">
          <Action
            variant="primary"
            id="login-submit"
            type="submit"
            pending={pending}
            pendingLabel={texts.signingIn}
          >
            {texts.login}
          </Action>
        </div>
        <div role="alert" className="login-page__alert live-region">
          {alert ? <AlertMessage text={texts[alert]} /> : null}
        </div>
      </form>
      <div className="login-page__links">
        <Link to="/crear-cuenta">{texts.createAccountLink}</Link>
        <Link to="/recuperar-contrasena">{texts.forgotPasswordLink}</Link>
      </div>
    </AuthCard>
  );
};

export default LoginPage;
