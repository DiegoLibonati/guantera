import { passwordHelper } from "@/helpers/password.helper";

const family = "\u{1F468}‍\u{1F469}‍\u{1F467}";
const nandu = "ñandú123";
const nanduNfd = "ñandú123";

describe("passwordHelper.validateNewPassword", () => {
  it("devuelve passwordRequired con la contraseña vacía", () => {
    expect(passwordHelper.validateNewPassword("")).toEqual({ ok: false, code: "passwordRequired" });
  });

  it("devuelve passwordTooShort con 7 caracteres", () => {
    expect(passwordHelper.validateNewPassword("auto123")).toEqual({
      ok: false,
      code: "passwordTooShort",
    });
  });

  it("devuelve passwordTooLong con 65 grafemas", () => {
    expect(passwordHelper.validateNewPassword("a".repeat(65))).toEqual({
      ok: false,
      code: "passwordTooLong",
    });
  });

  it.each(["auto1234", "Auto1234", nandu, "a".repeat(64), "  auto1234  ", "€".repeat(8)])(
    "acepta %p sin recortarla",
    (raw) => {
      expect(passwordHelper.validateNewPassword(raw)).toEqual({ ok: true, value: raw });
    }
  );

  it("cuenta los grafemas: 8 familias son 8 caracteres", () => {
    const raw = family.repeat(8);
    expect(passwordHelper.validateNewPassword(raw)).toEqual({ ok: true, value: raw });
    expect(passwordHelper.validateNewPassword(family.repeat(7))).toEqual({
      ok: false,
      code: "passwordTooShort",
    });
  });

  it("acepta una contraseña en NFD y la devuelve en NFC", () => {
    expect(nanduNfd).not.toBe(nandu);
    expect(passwordHelper.validateNewPassword(nanduNfd)).toEqual({ ok: true, value: nandu });
  });
});

describe("passwordHelper.validateCurrentPassword", () => {
  it("devuelve passwordRequired solo con la contraseña vacía", () => {
    expect(passwordHelper.validateCurrentPassword("")).toEqual({
      ok: false,
      code: "passwordRequired",
    });
  });

  it("acepta una contraseña corta y la devuelve en NFC", () => {
    expect(passwordHelper.validateCurrentPassword("auto123")).toEqual({
      ok: true,
      value: "auto123",
    });
    expect(passwordHelper.validateCurrentPassword(nanduNfd)).toEqual({ ok: true, value: nandu });
  });
});

describe("passwordHelper.countGraphemes", () => {
  it("cuenta los grafemas", () => {
    expect(passwordHelper.countGraphemes(family)).toBe(1);
    expect(passwordHelper.countGraphemes(nanduNfd)).toBe(8);
  });
});
