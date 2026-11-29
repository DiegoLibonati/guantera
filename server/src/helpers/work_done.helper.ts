import {
  SUPPORTED_CODE_POINT_RANGES,
  SUPPORTED_EXTRA_CODE_POINTS,
} from "@/constants/supported_characters.constant";
import { WORK_DONE_MAX_CHARS, WORK_DONE_MAX_LINES } from "@/constants/vars.constant";

const isSupportedCodePoint = (codePoint: number): boolean =>
  SUPPORTED_EXTRA_CODE_POINTS.has(codePoint) ||
  SUPPORTED_CODE_POINT_RANGES.some(([start, end]) => codePoint >= start && codePoint <= end);

const isNormalizedWorkDone = (value: string): boolean => {
  if (value !== value.normalize("NFC") || value !== value.trim()) return false;
  if (value.length < 1 || value.length > WORK_DONE_MAX_CHARS) return false;
  if (value.split("\n").length > WORK_DONE_MAX_LINES) return false;
  return Array.from(value).every((character) =>
    isSupportedCodePoint(character.codePointAt(0) ?? 0)
  );
};

export const workDoneHelper = { isSupportedCodePoint, isNormalizedWorkDone };
