import type { FieldErrors, Result, SessionAccount } from "@/types/app";

import AccountDAO from "@/daos/account.dao";
import ActivityLogDAO from "@/daos/activity_log.dao";
import EmailSendDAO from "@/daos/email_send.dao";
import LoginGuardDAO from "@/daos/login_guard.dao";

import MailService from "@/services/mail.service";
import PasswordService from "@/services/password.service";
import TombstoneService from "@/services/tombstone.service";

import { emailHelper } from "@/helpers/email.helper";
import { emailKeyHelper } from "@/helpers/email_key.helper";
import { passwordHelper } from "@/helpers/password.helper";
import { tokenHelper } from "@/helpers/token.helper";

import Db from "@/configs/db.config";
import { env } from "@/configs/env.config";

import { ERROR_CODES } from "@/constants/codes.constant";
import { MAX_FAILED_ATTEMPTS } from "@/constants/vars.constant";

interface EmailValue {
  email: string;
}

interface ConfirmedSession {
  email: string;
  sessionToken: string;
}

interface VerifiedAccount {
  emailKey: Buffer;
  passwordHash: string;
}

const deliverConfirmation = async (
  email: string,
  token: string,
  emailKey: Buffer,
  reservedAt: string,
  ip: string | null
): Promise<Result<EmailValue>> => {
  try {
    await MailService.sendConfirmationEmail(email, token);
  } catch {
    await EmailSendDAO.releaseAfterFailure(emailKey, "confirm", reservedAt, email, ip);
    return { ok: false, code: ERROR_CODES.emailUnavailable };
  }
  return { ok: true, value: { email } };
};

const AccountService = {
  createAccount: async (
    rawEmail: string,
    rawPassword: string,
    ip: string | null
  ): Promise<Result<EmailValue>> => {
    const email = emailHelper.validateEmail(rawEmail);
    const password = passwordHelper.validateNewPassword(rawPassword);
    if (!email.ok || !password.ok) {
      const fields: FieldErrors = {};
      if (!email.ok) fields.email = email.code;
      if (!password.ok) fields.password = password.code;
      return { ok: false, code: ERROR_CODES.invalidFields, fields };
    }
    const passwordHash = await PasswordService.hash(password.value);
    const link = tokenHelper.createToken();
    const emailKey = emailKeyHelper.compute(email.value, env.EMAIL_KEY_SECRET);
    const reservation = await Db.transaction<Result<string>>(async (tx) => {
      const accountId = await AccountDAO.createOrReplaceUnconfirmed(
        { email: email.value, passwordHash, linkHash: link.hash },
        tx
      );
      if (accountId === null)
        return { commit: false, value: { ok: false, code: ERROR_CODES.emailTaken } };
      const reservedAt = await EmailSendDAO.reserve(emailKey, "confirm", tx);
      if (reservedAt === null) {
        return { commit: false, value: { ok: false, code: ERROR_CODES.emailRateLimited } };
      }
      await ActivityLogDAO.insert("account_created", email.value, ip, tx);
      return { commit: true, value: { ok: true, value: reservedAt } };
    });
    if (!reservation.ok) return reservation;
    return deliverConfirmation(email.value, link.token, emailKey, reservation.value, ip);
  },

  resendConfirmation: async (rawEmail: string, ip: string | null): Promise<Result<EmailValue>> => {
    const email = emailHelper.validateEmail(rawEmail);
    if (!email.ok)
      return { ok: false, code: ERROR_CODES.invalidFields, fields: { email: email.code } };
    const link = tokenHelper.createToken();
    const emailKey = emailKeyHelper.compute(email.value, env.EMAIL_KEY_SECRET);
    const reservation = await Db.transaction<Result<string | null>>(async (tx) => {
      const accountId = await AccountDAO.renewConfirmLink(email.value, link.hash, tx);
      if (accountId === null) return { commit: true, value: { ok: true, value: null } };
      const reservedAt = await EmailSendDAO.reserve(emailKey, "confirm", tx);
      if (reservedAt === null) {
        return { commit: false, value: { ok: false, code: ERROR_CODES.emailRateLimited } };
      }
      await ActivityLogDAO.insert("confirmation_link_requested", email.value, ip, tx);
      return { commit: true, value: { ok: true, value: reservedAt } };
    });
    if (!reservation.ok) return reservation;
    if (reservation.value === null) return { ok: true, value: { email: email.value } };
    return deliverConfirmation(email.value, link.token, emailKey, reservation.value, ip);
  },

  confirmEmail: async (token: string, ip: string | null): Promise<Result<ConfirmedSession>> => {
    const session = tokenHelper.createToken();
    const email = await AccountDAO.confirm({
      linkHash: tokenHelper.hashToken(token),
      sessionHash: session.hash,
      ip,
    });
    if (email === null) return { ok: false, code: ERROR_CODES.linkExpired };
    return { ok: true, value: { email, sessionToken: session.token } };
  },

  deleteAccount: async (
    account: SessionAccount,
    rawPassword: string,
    ip: string | null
  ): Promise<Result<null>> => {
    const password = passwordHelper.validateCurrentPassword(rawPassword);
    if (!password.ok) {
      return { ok: false, code: ERROR_CODES.invalidFields, fields: { password: password.code } };
    }
    const verified = await AccountService.verifyPassword(account, password.value, ip);
    if (!verified.ok) return verified;
    try {
      await TombstoneService.write(account.id);
    } catch {
      return { ok: false, code: ERROR_CODES.unavailable };
    }
    await AccountDAO.deleteWithLog({
      accountId: account.id,
      emailKey: verified.value.emailKey,
      ip,
    });
    return { ok: true, value: null };
  },

  verifyPassword: async (
    account: SessionAccount,
    password: string,
    ip: string | null
  ): Promise<Result<VerifiedAccount>> => {
    const emailKey = emailKeyHelper.compute(account.email, env.EMAIL_KEY_SECRET);
    const reservation = await LoginGuardDAO.reserveForAccount(emailKey, account.id);
    if (reservation === null) return { ok: false, code: ERROR_CODES.tooManyAttempts };
    if (reservation.passwordHash === null) return { ok: false, code: ERROR_CODES.sessionClosed };
    const correct = await PasswordService.verify(reservation.passwordHash, password);
    if (!correct) {
      await ActivityLogDAO.insert(
        reservation.attempt === MAX_FAILED_ATTEMPTS ? "login_locked" : "login_failed",
        account.email,
        ip
      );
      return { ok: false, code: ERROR_CODES.wrongPassword };
    }
    return { ok: true, value: { emailKey, passwordHash: reservation.passwordHash } };
  },
};

export default AccountService;
