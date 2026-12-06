import Mailer from "@/configs/mailer.config";
import { env } from "@/configs/env.config";

import {
  CONFIRM_LINK_PATH,
  CONFIRMATION_EMAIL,
  EMAIL_CHANGE_EMAIL,
  EMAIL_CHANGE_LINK_PATH,
  EMAIL_LINK_PLACEHOLDER,
  PASSWORD_RESET_EMAIL,
  RESET_LINK_PATH,
} from "@/constants/emails.constant";

interface EmailTemplate {
  subject: string;
  text: string;
}

const sendWithLink = async (
  to: string,
  path: string,
  token: string,
  template: EmailTemplate
): Promise<void> => {
  const link = `${env.APP_URL}${path}${token}`;
  await Mailer.send({
    from: env.MAIL_FROM,
    to,
    subject: template.subject,
    text: template.text.replace(EMAIL_LINK_PLACEHOLDER, link),
  });
};

const MailService = {
  sendConfirmationEmail: (to: string, token: string): Promise<void> =>
    sendWithLink(to, CONFIRM_LINK_PATH, token, CONFIRMATION_EMAIL),

  sendPasswordResetEmail: (to: string, token: string): Promise<void> =>
    sendWithLink(to, RESET_LINK_PATH, token, PASSWORD_RESET_EMAIL),

  sendEmailChangeEmail: (to: string, token: string): Promise<void> =>
    sendWithLink(to, EMAIL_CHANGE_LINK_PATH, token, EMAIL_CHANGE_EMAIL),
};

export default MailService;
