import { validateEmail } from "@/helpers/validateEmail";

const ofLength = (length: number): string => `${"a".repeat(length - "@mail.com".length)}@mail.com`;

describe("validateEmail", () => {
  it.each(["", "   "])("should return emailRequired for %p", (raw) => {
    expect(validateEmail(raw)).toEqual({ ok: false, error: "emailRequired" });
  });

  it.each(["ana@mail", "ana mail.com", "ana@@mail.com", ofLength(255)])(
    "should return emailInvalid for %p",
    (raw) => {
      expect(validateEmail(raw)).toEqual({ ok: false, error: "emailInvalid" });
    }
  );

  it.each(["ana@mail.com", "Ana@Mail.com", " ana@mail.com "])(
    "should normalize %p to ana@mail.com",
    (raw) => {
      expect(validateEmail(raw)).toEqual({ ok: true, value: "ana@mail.com" });
    }
  );

  it("should accept an email of 254 characters", () => {
    expect(validateEmail(ofLength(254))).toEqual({ ok: true, value: ofLength(254) });
  });
});
