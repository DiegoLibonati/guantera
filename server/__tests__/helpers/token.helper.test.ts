import { createHash } from "node:crypto";

import { tokenHelper } from "@/helpers/token.helper";

describe("tokenHelper", () => {
  it("createToken devuelve un token base64url de 43 caracteres y su SHA-256", () => {
    const { token, hash } = tokenHelper.createToken();

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Buffer.isBuffer(hash)).toBe(true);
    expect(hash).toHaveLength(32);
    expect(hash.equals(createHash("sha256").update(token).digest())).toBe(true);
  });

  it("createToken da un token distinto en cada llamada", () => {
    expect(tokenHelper.createToken().token).not.toBe(tokenHelper.createToken().token);
  });

  it("hashToken da siempre el mismo Buffer para el mismo token", () => {
    const { token, hash } = tokenHelper.createToken();

    expect(tokenHelper.hashToken(token).equals(hash)).toBe(true);
    expect(tokenHelper.hashToken(token).equals(tokenHelper.hashToken(token))).toBe(true);
  });
});
