import type { FieldErrors, Result } from "@/types/app";

import ActivityLogDAO from "@/daos/activity_log.dao";
import LoginGuardDAO from "@/daos/login_guard.dao";
import SessionDAO from "@/daos/session.dao";

import PasswordService from "@/services/password.service";

import { emailHelper } from "@/helpers/email.helper";
import { emailKeyHelper } from "@/helpers/email_key.helper";
import { passwordHelper } from "@/helpers/password.helper";
import { tokenHelper } from "@/helpers/token.helper";

import { env } from "@/configs/env.config";

import { ERROR_CODES } from "@/constants/codes.constant";
import { MAX_FAILED_ATTEMPTS } from "@/constants/vars.constant";

interface OpenedSession {
  email: string;
  sessionToken: string;
}

const SessionService = {
  login: async (
    rawEmail: string,
    rawPassword: string,
    ip: string | null
  ): Promise<Result<OpenedSession>> => {
    const email = emailHelper.validateEmail(rawEmail);
    const password = passwordHelper.validateCurrentPassword(rawPassword);
    if (!email.ok || !password.ok) {
      const fields: FieldErrors = {};
      if (!email.ok) fields.email = email.code;
      if (!password.ok) fields.password = password.code;
      return { ok: false, code: ERROR_CODES.invalidFields, fields };
    }
    const emailKey = emailKeyHelper.compute(email.value, env.EMAIL_KEY_SECRET);
    const reservation = await LoginGuardDAO.reserveForLogin(emailKey, email.value);
    if (reservation === null) return { ok: false, code: ERROR_CODES.tooManyAttempts };
    const correct =
      reservation.passwordHash === null
        ? await PasswordService.verifyAgainstDummy(password.value)
        : await PasswordService.verify(reservation.passwordHash, password.value);
    if (correct && reservation.confirmed && reservation.accountId !== null) {
      const session = tokenHelper.createToken();
      await SessionDAO.openAfterLogin({
        emailKey,
        sessionHash: session.hash,
        accountId: reservation.accountId,
        email: email.value,
        ip,
      });
      return { ok: true, value: { email: email.value, sessionToken: session.token } };
    }
    if (correct) {
      await LoginGuardDAO.clear(emailKey);
      return { ok: false, code: ERROR_CODES.emailNotConfirmed, email: email.value };
    }
    await ActivityLogDAO.insert(
      reservation.attempt === MAX_FAILED_ATTEMPTS ? "login_locked" : "login_failed",
      email.value,
      ip
    );
    return { ok: false, code: ERROR_CODES.invalidCredentials };
  },

  logout: async (token: string | null): Promise<void> => {
    if (token === null) return;
    await SessionDAO.close(tokenHelper.hashToken(token));
  },
};

export default SessionService;
