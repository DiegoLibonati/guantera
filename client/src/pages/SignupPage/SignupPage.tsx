import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";

import type { JSX } from "react";
import type { FieldErrorKey, RouteState } from "@/types/app";

import Action from "@/components/Action/Action";
import AlertMessage from "@/components/AlertMessage/AlertMessage";
import AuthCard from "@/components/AuthCard/AuthCard";
import PasswordField from "@/components/PasswordField/PasswordField";
import TextField from "@/components/TextField/TextField";

import { validateEmail } from "@/helpers/validateEmail";
import { validatePassword } from "@/helpers/validatePassword";

import AccountService from "@/services/accountService";

import { texts } from "@/constants/texts";

import "@/pages/SignupPage/SignupPage.css";

type SignupErrors = Partial<Record<"email" | "password", FieldErrorKey | "emailTaken">>;

type SignupAlert = "emailRateLimited" | "saveError";

const SignupPage = (): JSX.Element => {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<SignupErrors>({});
  const [alert, setAlert] = useState<SignupAlert | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const showErrors = (next: SignupErrors): void => {
    setErrors(next);
    if (next.email) emailRef.current?.focus();
    else if (next.password) passwordRef.current?.focus();
  };

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pendingRef.current) return;
    setAlert(null);
    const emailResult = validateEmail(email);
    const passwordResult = validatePassword(password, "new");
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
    const result = await AccountService.createAccount(emailResult.value, passwordResult.value);
    pendingRef.current = false;
    setPending(false);
    if (result.ok) {
      const state: RouteState = { email: result.data.email, confirm: "sent" };
      void navigate("/confirma-tu-email", { state });
      return;
    }
    if (result.kind === "http") {
      const { code, fields } = result.body;
      if (code === "emailTaken") {
        showErrors({ email: "emailTaken" });
        return;
      }
      if (code === "emailRateLimited") {
        setAlert("emailRateLimited");
        return;
      }
      if (code === "invalidFields" && fields) {
        showErrors(fields);
        return;
      }
    }
    setAlert("saveError");
  };

  const errorText = (field: keyof SignupErrors): string | undefined => {
    const key = errors[field];
    return key ? texts[key] : undefined;
  };

  return (
    <AuthCard title={texts.signupTitle} headingRef={headingRef}>
      <form
        noValidate
        className="signup-page__form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <TextField
          id="signup-email"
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
          id="signup-password"
          label={texts.passwordLabel}
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          hint={texts.passwordHint}
          error={errorText("password")}
          inputRef={passwordRef}
        />
        <div className="signup-page__actions">
          <Action
            variant="primary"
            id="signup-submit"
            type="submit"
            pending={pending}
            pendingLabel={texts.creatingAccount}
          >
            {texts.createAccount}
          </Action>
        </div>
        <p className="signup-page__privacy">{texts.privacyNotice}</p>
        <div role="alert" className="signup-page__alert live-region">
          {alert ? <AlertMessage text={texts[alert]} /> : null}
        </div>
      </form>
      <div className="signup-page__links">
        <Link to="/iniciar-sesion">{texts.haveAccountLink}</Link>
      </div>
    </AuthCard>
  );
};

export default SignupPage;
