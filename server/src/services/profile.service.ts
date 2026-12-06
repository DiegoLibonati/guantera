import type {
  FieldErrors,
  FieldResult,
  PendingEmail,
  Profile,
  Result,
  SessionAccount,
} from "@/types/app";

import AccountDAO from "@/daos/account.dao";
import EmailChangeDAO from "@/daos/email_change.dao";

import AccountService from "@/services/account.service";
import MailService from "@/services/mail.service";
import PasswordService from "@/services/password.service";

import { dbErrorHelper } from "@/helpers/db_error.helper";
import { emailHelper } from "@/helpers/email.helper";
import { emailKeyHelper } from "@/helpers/email_key.helper";
import { passwordHelper } from "@/helpers/password.helper";
import { tokenHelper } from "@/helpers/token.helper";

import { env } from "@/configs/env.config";

import { ERROR_CODES, FIELD_CODES } from "@/constants/codes.constant";
import { ACCOUNT_EMAIL_KEY } from "@/constants/vars.constant";

interface EmailValue {
  email: string;
}

interface Reservation {
  taken: boolean;
  reservedAt: string | null;
}

interface ReservationInput {
  account: SessionAccount;
  accountEmailKey: Buffer;
  newEmail: string;
  newEmailKey: Buffer;
  tokenHash: Buffer;
  ip: string | null;
}

const validateNewEmail = (account: SessionAccount, rawEmail: string): FieldResult<string> => {
  const email = emailHelper.validateEmail(rawEmail);
  if (email.ok && email.value === account.email) {
    return { ok: false, code: FIELD_CODES.emailUnchanged };
  }
  return email;
};

const validateNewPassword = (
  current: FieldResult<string>,
  rawNewPassword: string
): FieldResult<string> => {
  if (current.ok && passwordHelper.normalizePassword(rawNewPassword) === current.value) {
    return { ok: false, code: FIELD_CODES.passwordUnchanged };
  }
  return passwordHelper.validateNewPassword(rawNewPassword);
};

const reserveEmailChange = async ({
  account,
  accountEmailKey,
  newEmail,
  newEmailKey,
  tokenHash,
  ip,
}: ReservationInput): Promise<Result<Reservation>> => {
  try {
    const reservation = await EmailChangeDAO.request({
      accountEmailKey,
      newEmailKey,
      accountId: account.id,
      newEmail,
      tokenHash,
      accountEmail: account.email,
      ip,
    });
    return { ok: true, value: reservation };
  } catch (error) {
    if (dbErrorHelper.isForeignKeyViolation(error)) {
      return { ok: false, code: ERROR_CODES.sessionClosed };
    }
    throw error;
  }
};

const ProfileService = {
  getProfile: async (account: SessionAccount): Promise<Profile> => {
    const pendingEmail = await EmailChangeDAO.findPending(account.id);
    return { email: account.email, pendingEmail };
  },

  requestEmailChange: async (
    account: SessionAccount,
    rawEmail: string,
    rawPassword: string,
    ip: string | null
  ): Promise<Result<PendingEmail>> => {
    const email = validateNewEmail(account, rawEmail);
    const password = passwordHelper.validateCurrentPassword(rawPassword);
    if (!email.ok || !password.ok) {
      const fields: FieldErrors = {};
      if (!email.ok) fields.email = email.code;
      if (!password.ok) fields.password = password.code;
      return { ok: false, code: ERROR_CODES.invalidFields, fields };
    }
    const verified = await AccountService.verifyPassword(account, password.value, ip);
    if (!verified.ok) return verified;
    const link = tokenHelper.createToken();
    const newEmailKey = emailKeyHelper.compute(email.value, env.EMAIL_KEY_SECRET);
    const reservation = await reserveEmailChange({
      account,
      accountEmailKey: verified.value.emailKey,
      newEmail: email.value,
      newEmailKey,
      tokenHash: link.hash,
      ip,
    });
    if (!reservation.ok) return reservation;
    if (reservation.value.taken) return { ok: false, code: ERROR_CODES.emailTaken };
    const { reservedAt } = reservation.value;
    if (reservedAt === null) return { ok: false, code: ERROR_CODES.emailRateLimited };
    try {
      await MailService.sendEmailChangeEmail(email.value, link.token);
    } catch {
      await EmailChangeDAO.cancelAfterFailure({
        accountId: account.id,
        tokenHash: link.hash,
        newEmailKey,
        reservedAt,
        newEmail: email.value,
        ip,
      });
      return { ok: false, code: ERROR_CODES.emailUnavailable };
    }
    return { ok: true, value: { pendingEmail: email.value } };
  },

  confirmEmailChange: async (token: string, ip: string | null): Promise<Result<EmailValue>> => {
    const tokenHash = tokenHelper.hashToken(token);
    try {
      const outcome = await EmailChangeDAO.confirm(tokenHash, ip);
      if (outcome === null) return { ok: false, code: ERROR_CODES.linkExpired };
      if (outcome.taken) return { ok: false, code: ERROR_CODES.emailTaken };
      return { ok: true, value: { email: outcome.email } };
    } catch (error) {
      if (!dbErrorHelper.isUniqueViolation(error, ACCOUNT_EMAIL_KEY)) throw error;
      await EmailChangeDAO.cancelByToken(tokenHash);
      return { ok: false, code: ERROR_CODES.emailTaken };
    }
  },

  changePassword: async (
    account: SessionAccount,
    sessionToken: string,
    rawPassword: string,
    rawNewPassword: string,
    ip: string | null
  ): Promise<Result<null>> => {
    const password = passwordHelper.validateCurrentPassword(rawPassword);
    const newPassword = validateNewPassword(password, rawNewPassword);
    if (!password.ok || !newPassword.ok) {
      const fields: FieldErrors = {};
      if (!password.ok) fields.password = password.code;
      if (!newPassword.ok) fields.newPassword = newPassword.code;
      return { ok: false, code: ERROR_CODES.invalidFields, fields };
    }
    const verified = await AccountService.verifyPassword(account, password.value, ip);
    if (!verified.ok) return verified;
    const passwordHash = await PasswordService.hash(newPassword.value);
    const changed = await AccountDAO.changePassword({
      accountId: account.id,
      passwordHash,
      verifiedHash: verified.value.passwordHash,
      sessionHash: tokenHelper.hashToken(sessionToken),
      emailKey: verified.value.emailKey,
      ip,
    });
    if (!changed) return { ok: false, code: ERROR_CODES.sessionClosed };
    return { ok: true, value: null };
  },
};

export default ProfileService;
