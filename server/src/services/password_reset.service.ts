import type { PendingReset, Result } from "@/types/app";

import AccountDAO from "@/daos/account.dao";
import ActivityLogDAO from "@/daos/activity_log.dao";
import EmailSendDAO from "@/daos/email_send.dao";

import MailService from "@/services/mail.service";
import PasswordService from "@/services/password.service";

import { emailHelper } from "@/helpers/email.helper";
import { emailKeyHelper } from "@/helpers/email_key.helper";
import { passwordHelper } from "@/helpers/password.helper";
import { tokenHelper } from "@/helpers/token.helper";

import Db from "@/configs/db.config";
import { env } from "@/configs/env.config";

import { ERROR_CODES } from "@/constants/codes.constant";

const PasswordResetService = {
  requestLink: async (
    rawEmail: string,
    ip: string | null
  ): Promise<Result<PendingReset | null>> => {
    const email = emailHelper.validateEmail(rawEmail);
    if (!email.ok)
      return { ok: false, code: ERROR_CODES.invalidFields, fields: { email: email.code } };
    const link = tokenHelper.createToken();
    const emailKey = emailKeyHelper.compute(email.value, env.EMAIL_KEY_SECRET);
    const pending = await Db.transaction<PendingReset | null>(async (tx) => {
      const accountId = await AccountDAO.setResetLink(email.value, link.hash, tx);
      const reservedAt =
        accountId === null ? null : await EmailSendDAO.reserve(emailKey, "reset", tx);
      if (accountId !== null && reservedAt === null) return { commit: false, value: null };
      await ActivityLogDAO.insert("reset_link_requested", email.value, ip, tx);
      return {
        commit: true,
        value:
          reservedAt === null
            ? null
            : { email: email.value, emailKey, token: link.token, reservedAt, ip },
      };
    });
    return { ok: true, value: pending };
  },

  deliver: async (pending: PendingReset | null): Promise<void> => {
    if (pending === null) return;
    try {
      await MailService.sendPasswordResetEmail(pending.email, pending.token);
    } catch {
      try {
        await EmailSendDAO.releaseAfterFailure(
          pending.emailKey,
          "reset",
          pending.reservedAt,
          pending.email,
          pending.ip
        );
      } catch {
        return;
      }
    }
  },

  checkLink: async (token: string): Promise<Result<null>> => {
    const valid = await AccountDAO.isResetLinkValid(tokenHelper.hashToken(token));
    return valid ? { ok: true, value: null } : { ok: false, code: ERROR_CODES.linkExpired };
  },

  resetPassword: async (
    token: string,
    rawPassword: string,
    ip: string | null
  ): Promise<Result<null>> => {
    const password = passwordHelper.validateNewPassword(rawPassword);
    if (!password.ok) {
      return { ok: false, code: ERROR_CODES.invalidFields, fields: { password: password.code } };
    }
    const linkHash = tokenHelper.hashToken(token);
    const email = await AccountDAO.findEmailByResetLink(linkHash);
    if (email === null) return { ok: false, code: ERROR_CODES.linkExpired };
    const passwordHash = await PasswordService.hash(password.value);
    const changed = await AccountDAO.applyPasswordReset({
      linkHash,
      passwordHash,
      emailKey: emailKeyHelper.compute(email, env.EMAIL_KEY_SECRET),
      ip,
    });
    return changed ? { ok: true, value: null } : { ok: false, code: ERROR_CODES.linkExpired };
  },
};

export default PasswordResetService;
