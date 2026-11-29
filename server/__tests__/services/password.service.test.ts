import PasswordService from "@/services/password.service";

describe("PasswordService", () => {
  it("hash usa argon2id con los parámetros de OWASP", async () => {
    expect(await PasswordService.hash("auto1234")).toMatch(/^\$argon2id\$v=19\$m=19456,t=2,p=1\$/);
  });

  it("verify distingue la contraseña correcta de otra", async () => {
    const hash = await PasswordService.hash("auto1234");

    expect(await PasswordService.verify(hash, "auto1234")).toBe(true);
    expect(await PasswordService.verify(hash, "Auto1234")).toBe(false);
  });

  it("verify devuelve false con un hash que no es válido", async () => {
    expect(await PasswordService.verify("unused", "auto1234")).toBe(false);
  });

  it("verifyAgainstDummy siempre devuelve false después de prepare", async () => {
    await PasswordService.prepare();

    expect(await PasswordService.verifyAgainstDummy("auto1234")).toBe(false);
  });
});
