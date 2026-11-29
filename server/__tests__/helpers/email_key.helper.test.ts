import { createHmac, randomBytes } from "node:crypto";

import { emailKeyHelper } from "@/helpers/email_key.helper";

describe("emailKeyHelper.compute", () => {
  const secret = randomBytes(32);

  it("devuelve el HMAC-SHA256 de 32 bytes del email", () => {
    const key = emailKeyHelper.compute("ana@mail.com", secret);

    expect(key).toHaveLength(32);
    expect(key.equals(createHmac("sha256", secret).update("ana@mail.com").digest())).toBe(true);
  });

  it("da la misma clave para el mismo email", () => {
    expect(
      emailKeyHelper
        .compute("ana@mail.com", secret)
        .equals(emailKeyHelper.compute("ana@mail.com", secret))
    ).toBe(true);
  });

  it("da otra clave con otro email o con otro secreto", () => {
    const key = emailKeyHelper.compute("ana@mail.com", secret);

    expect(key.equals(emailKeyHelper.compute("juan@mail.com", secret))).toBe(false);
    expect(key.equals(emailKeyHelper.compute("ana@mail.com", randomBytes(32)))).toBe(false);
  });
});
