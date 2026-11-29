import nodemailer from "nodemailer";

import type { Transporter } from "nodemailer";
import type { MailMessage } from "@/types/mail";

import { env } from "@/configs/env.config";

let transport: Transporter | null = null;

const createTransport = (): Transporter =>
  nodemailer.createTransport({
    pool: true,
    maxConnections: 2,
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    requireTLS: !env.SMTP_SECURE && env.NODE_ENV === "production",
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
    ...(env.SMTP_USER === null
      ? {}
      : { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD ?? "" } }),
  });

const Mailer = {
  send: async (message: MailMessage): Promise<void> => {
    transport ??= createTransport();
    await transport.sendMail(message);
  },

  close: (): void => {
    transport?.close();
    transport = null;
  },
};

export default Mailer;
