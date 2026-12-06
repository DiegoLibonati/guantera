import { validatePasswordChange } from "@/helpers/validatePasswordChange";

const NFC = "café1234".normalize("NFC");
const NFD = "café1234".normalize("NFD");

describe("validatePasswordChange", () => {
  it.each([
    ["", "moto5678", { password: "passwordRequired" }],
    ["auto1234", "", { newPassword: "passwordRequired" }],
    ["auto1234", "moto567", { newPassword: "passwordTooShort" }],
    ["auto1234", "a".repeat(65), { newPassword: "passwordTooLong" }],
    ["auto1234", "auto1234", { newPassword: "passwordUnchanged" }],
    [NFC, NFD, { newPassword: "passwordUnchanged" }],
    ["moto567", "moto567", { newPassword: "passwordUnchanged" }],
    ["a".repeat(65), "a".repeat(65), { newPassword: "passwordUnchanged" }],
    ["", "", { password: "passwordRequired", newPassword: "passwordRequired" }],
    ["", "moto567", { password: "passwordRequired", newPassword: "passwordTooShort" }],
  ])("should return the field errors for %p and %p", (password, newPassword, errors) => {
    expect(validatePasswordChange(password, newPassword)).toEqual({ ok: false, errors });
  });

  it("should return both passwords in NFC when they are valid and different", () => {
    expect(validatePasswordChange(NFD, "moto5678".normalize("NFD"))).toEqual({
      ok: true,
      value: { password: NFC, newPassword: "moto5678" },
    });
  });
});
