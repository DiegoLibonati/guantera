import { validateEmailChange } from "@/helpers/validateEmailChange";

describe("validateEmailChange", () => {
  it.each([
    ["", "auto1234", { email: "emailRequired" }],
    ["ana@", "auto1234", { email: "emailInvalid" }],
    [" ANA@mail.com ", "auto1234", { email: "emailUnchanged" }],
    ["ana.perez@mail.com", "", { password: "passwordRequired" }],
    ["", "", { email: "emailRequired", password: "passwordRequired" }],
    [" ANA@mail.com ", "", { email: "emailUnchanged", password: "passwordRequired" }],
  ])("should return the field errors for %p and %p", (email, password, errors) => {
    expect(validateEmailChange(email, password, "ana@mail.com")).toEqual({ ok: false, errors });
  });

  it("should return the new email trimmed and lowercased with the password", () => {
    expect(validateEmailChange(" Ana.Perez@Mail.com ", "auto1234", "ana@mail.com")).toEqual({
      ok: true,
      value: { email: "ana.perez@mail.com", password: "auto1234" },
    });
  });

  it("should accept a short current password, because the server checks it", () => {
    expect(validateEmailChange("ana.perez@mail.com", "corta", "ana@mail.com")).toEqual({
      ok: true,
      value: { email: "ana.perez@mail.com", password: "corta" },
    });
  });
});
