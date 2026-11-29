import { createHmac } from "node:crypto";

const compute = (email: string, secret: Buffer): Buffer =>
  createHmac("sha256", secret).update(email).digest();

export const emailKeyHelper = { compute };
