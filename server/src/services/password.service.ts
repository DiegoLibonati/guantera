import argon2 from "@node-rs/argon2";
import { randomBytes } from "node:crypto";

import { ARGON2_OPTIONS } from "@/constants/vars.constant";

let dummyHash: string | null = null;

const PasswordService = {
  hash: (password: string): Promise<string> => argon2.hash(password, { ...ARGON2_OPTIONS }),

  verify: async (hash: string, password: string): Promise<boolean> => {
    try {
      return await argon2.verify(hash, password);
    } catch {
      return false;
    }
  },

  prepare: async (): Promise<void> => {
    dummyHash = await PasswordService.hash(randomBytes(32).toString("base64url"));
  },

  verifyAgainstDummy: async (password: string): Promise<false> => {
    if (dummyHash === null) await PasswordService.prepare();
    await PasswordService.verify(dummyHash ?? "", password);
    return false;
  },
};

export default PasswordService;
