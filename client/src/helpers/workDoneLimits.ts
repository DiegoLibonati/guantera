import { normalizeWorkDone } from "@/helpers/normalizeWorkDone";

import { WORK_DONE_MAX_CHARS, WORK_DONE_MAX_LINES } from "@/constants/vars";

const countWorkDoneCharacters = (value: string): number => value.trim().length;

const countWorkDoneLines = (value: string): number => value.trimStart().split("\n").length;

const isTyped = (inputType: string | undefined): boolean =>
  inputType !== undefined &&
  inputType.startsWith("insert") &&
  inputType !== "insertFromPaste" &&
  inputType !== "insertFromDrop";

const limitWorkDone = (previous: string, next: string, inputType: string | undefined): string => {
  const normalized = normalizeWorkDone(next);
  if (
    countWorkDoneCharacters(normalized) <= WORK_DONE_MAX_CHARS &&
    countWorkDoneLines(normalized) <= WORK_DONE_MAX_LINES
  ) {
    return normalized;
  }
  if (isTyped(inputType)) return previous;
  const leading = /^\s*/.exec(normalized)?.[0] ?? "";
  const rest = normalized.slice(leading.length);
  const limitedLines = rest.split("\n").slice(0, WORK_DONE_MAX_LINES).join("\n");
  return leading + limitedLines.slice(0, WORK_DONE_MAX_CHARS);
};

export const workDoneLimits = {
  countWorkDoneCharacters,
  countWorkDoneLines,
  limitWorkDone,
};
