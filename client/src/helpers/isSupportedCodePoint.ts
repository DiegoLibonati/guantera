import {
  SUPPORTED_CODE_POINT_RANGES,
  SUPPORTED_EXTRA_CODE_POINTS,
} from "@/constants/supportedCharacters";

export const isSupportedCodePoint = (codePoint: number): boolean =>
  SUPPORTED_EXTRA_CODE_POINTS.has(codePoint) ||
  SUPPORTED_CODE_POINT_RANGES.some(([start, end]) => codePoint >= start && codePoint <= end);
