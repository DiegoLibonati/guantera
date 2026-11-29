import { emailHelper } from "@/helpers/email.helper";

const ofLength = (length: number): string => `${"a".repeat(length - "@mail.com".length)}@mail.com`;

describe("emailHelper.validateEmail", () => {
  it.each(["", "   "])("devuelve emailRequired con %p", (raw) => {
    expect(emailHelper.validateEmail(raw)).toEqual({ ok: false, code: "emailRequired" });
  });

  it.each(["ana@mail", "ana mail.com", "ana@@mail.com", ofLength(255)])(
    "devuelve emailInvalid con %p",
    (raw) => {
      expect(emailHelper.validateEmail(raw)).toEqual({ ok: false, code: "emailInvalid" });
    }
  );

  it.each(["ana@mail.com", "Ana@Mail.com", " ana@mail.com "])(
    "normaliza %p a ana@mail.com",
    (raw) => {
      expect(emailHelper.validateEmail(raw)).toEqual({ ok: true, value: "ana@mail.com" });
    }
  );

  it("acepta un email de 254 caracteres", () => {
    expect(emailHelper.validateEmail(ofLength(254))).toEqual({ ok: true, value: ofLength(254) });
  });

  it("normalizeEmail saca los espacios y pasa a minúsculas", () => {
    expect(emailHelper.normalizeEmail("  Ana@Mail.COM ")).toBe("ana@mail.com");
  });
});
