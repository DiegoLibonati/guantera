import Mailer from "@/configs/mailer.config";

import MailService from "@/services/mail.service";

describe("MailService", () => {
  it("sendConfirmationEmail manda el email de confirmación en texto plano con el enlace", async () => {
    const send = jest.spyOn(Mailer, "send").mockResolvedValue(undefined);

    await MailService.sendConfirmationEmail("ana@mail.com", "tok");

    expect(send).toHaveBeenCalledWith({
      from: "Guantera <no-responder@guantera.test>",
      to: "ana@mail.com",
      subject: "Confirmá tu email de Guantera",
      text: "Hola. Tocá este enlace para confirmar tu email y entrar a Guantera: http://localhost:3000/#/confirmar-email/tok. El enlace sirve una sola vez y vence en 24 horas. Si no creaste una cuenta en Guantera, ignorá este email.",
    });
  });

  it("sendPasswordResetEmail manda el email de recuperación con el enlace", async () => {
    const send = jest.spyOn(Mailer, "send").mockResolvedValue(undefined);

    await MailService.sendPasswordResetEmail("ana@mail.com", "tok");

    expect(send).toHaveBeenCalledWith({
      from: "Guantera <no-responder@guantera.test>",
      to: "ana@mail.com",
      subject: "Recuperá tu contraseña de Guantera",
      text: "Hola. Tocá este enlace para crear una contraseña nueva: http://localhost:3000/#/contrasena-nueva/tok. El enlace sirve una sola vez y vence en 1 hora. Si no pediste una contraseña nueva, ignorá este email: tu contraseña sigue igual.",
    });
  });

  it("sendConfirmationEmail deja subir el error del SMTP", async () => {
    jest.spyOn(Mailer, "send").mockRejectedValue(new Error("smtp"));

    await expect(MailService.sendConfirmationEmail("ana@mail.com", "tok")).rejects.toThrow("smtp");
  });
});
