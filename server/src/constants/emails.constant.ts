export const EMAIL_LINK_PLACEHOLDER = "[enlace]";
export const CONFIRM_LINK_PATH = "/#/verify-email/confirm/";
export const RESET_LINK_PATH = "/#/reset-password/";
export const EMAIL_CHANGE_LINK_PATH = "/#/verify-email-change/";

export const CONFIRMATION_EMAIL = {
  subject: "Confirmá tu email de Guantera",
  text: "Hola. Tocá este enlace para confirmar tu email y entrar a Guantera:\n\n[enlace]\n\nEl enlace sirve una sola vez y vence en 24 horas. Si no creaste una cuenta en Guantera, ignorá este email.",
} as const;

export const PASSWORD_RESET_EMAIL = {
  subject: "Recuperá tu contraseña de Guantera",
  text: "Hola. Tocá este enlace para crear una contraseña nueva:\n\n[enlace]\n\nEl enlace sirve una sola vez y vence en 1 hora. Si no pediste una contraseña nueva, ignorá este email: tu contraseña sigue igual.",
} as const;

export const EMAIL_CHANGE_EMAIL = {
  subject: "Confirmá tu nuevo email de Guantera",
  text: "Hola. Tocá este enlace para confirmar tu nuevo email de Guantera:\n\n[enlace]\n\nEl enlace sirve una sola vez y vence en 24 horas. Si no pediste este cambio, ignorá este email.",
} as const;
