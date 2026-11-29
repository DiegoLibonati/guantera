import { createHash, randomBytes } from "node:crypto";

import { TOKEN_BYTES } from "@/constants/vars.constant";

interface CreatedToken {
  token: string;
  hash: Buffer;
}

const hashToken = (token: string): Buffer => createHash("sha256").update(token).digest();

const createToken = (): CreatedToken => {
  const token = randomBytes(TOKEN_BYTES).toString("base64url");
  return { token, hash: hashToken(token) };
};

export const tokenHelper = { createToken, hashToken };
