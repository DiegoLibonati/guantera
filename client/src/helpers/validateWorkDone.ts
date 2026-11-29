import type { ParseResult } from "@/types/app";

import { isSupportedCodePoint } from "@/helpers/isSupportedCodePoint";
import { normalizeWorkDone } from "@/helpers/normalizeWorkDone";

export const validateWorkDone = (value: string): ParseResult<string> => {
  const text = normalizeWorkDone(value).trim();
  if (text === "") return { ok: false, error: "workDoneRequired" };
  for (const character of text) {
    if (!isSupportedCodePoint(character.codePointAt(0) ?? 0)) {
      return { ok: false, error: "workDoneUnsupportedCharacters" };
    }
  }
  return { ok: true, value: text };
};
