export const WORK_DONE_MAX_CHARS = 500;
export const WORK_DONE_MAX_LINES = 20;
export const KM_MAX = 2_000_000;
export const COST_MAX_CENTS = 99_999_999_999;
export const MIN_DATE_ISO = "1900-01-01";
export const API_BASE_PATH = "/api";
export const API_TIMEOUT_MS = 15_000;
export const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_GRAPHEMES = 8;
export const PASSWORD_MAX_GRAPHEMES = 64;
export const PDF_PRELOAD_FALLBACK_MS = 1_000;
export const MAX_VEHICLES = 20;
export const TOAST_DURATION_MS = 3_000;
export const SEARCH_DEBOUNCE_MS = 300;
export const SEARCH_QUERY_MAX_CHARS = 500;
export const PROFILE_PATH = "/profile";
export const PAGE_PARAM = "page";
export const YEAR_PARAM = "year";
export const MAX_PAGE = 999_999;
export const MIN_SEARCH_YEAR = 1900;
export const MAX_SEARCH_YEAR = 9999;
export const ICON_STROKE_WIDTH = 1.75;
export const ICON_VIEWBOX_SIZE = 24;
export const ICON_SIZES = { error: 16, control: 20, state: 32, avatar: 56 } as const;
export const TOOLTIP_DELAY_MS = 500;
export const TOOLTIP_VIEWPORT_MARGIN_REM = 0.5;
export const COARSE_POINTER_QUERY = "(pointer: coarse)";
export const WIDE_SCREEN_QUERY = "(min-width: 40rem)";
export const HOVER_QUERY = "(any-hover: hover)";

export const LOGBOOK_PAGE_WIDTH = 419.53;
export const LOGBOOK_PAGE_HEIGHT = 595.28;
export const LOGBOOK_MARGIN_X = 40;
export const LOGBOOK_CONTENT_WIDTH = LOGBOOK_PAGE_WIDTH - 2 * LOGBOOK_MARGIN_X;
export const LOGBOOK_CONTENT_TOP = 547.28;
export const LOGBOOK_CONTENT_BOTTOM = 56;
export const LOGBOOK_FOOTER_Y = 28;
export const LOGBOOK_FOOTER_SIZE = 9;
export const LOGBOOK_HEADING_SIZE = 18;
export const LOGBOOK_HEADING_HEIGHT = 32;
export const LOGBOOK_LABEL_SIZE = 10;
export const LOGBOOK_VALUE_SIZE = 12;
export const LOGBOOK_VALUE_X = 130;
export const LOGBOOK_ROW_HEIGHT = 24;
export const LOGBOOK_WORK_DONE_LABEL_HEIGHT = 16;
export const LOGBOOK_WORK_DONE_MAX_SIZE = 11;
export const LOGBOOK_WORK_DONE_MIN_SIZE = 7;
export const LOGBOOK_WORK_DONE_SIZE_STEP = 0.5;
export const LOGBOOK_LINE_HEIGHT_FACTOR = 1.25;
export const LOGBOOK_WORK_DONE_MAX_HEIGHT =
  LOGBOOK_CONTENT_TOP -
  LOGBOOK_HEADING_HEIGHT -
  3 * LOGBOOK_ROW_HEIGHT -
  LOGBOOK_WORK_DONE_LABEL_HEIGHT -
  LOGBOOK_CONTENT_BOTTOM;
export const LOGBOOK_COVER_TITLE_SIZE = 28;
export const LOGBOOK_COVER_SUBTITLE_SIZE = 16;
export const LOGBOOK_COVER_PLATE_SIZE = 24;
export const LOGBOOK_COVER_TEXT_SIZE = 12;
export const LOGBOOK_ACCENT_RGB = [11, 58, 142] as const;
export const LOGBOOK_INK_RGB = [17, 20, 24] as const;
export const LOGBOOK_PLATE_BORDER_WIDTH = 1.5;
export const LOGBOOK_PLATE_RADIUS = 3;
export const LOGBOOK_PLATE_BAND_HEIGHT = 3;
export const LOGBOOK_PLATE_PADDING_X = 10;
export const LOGBOOK_PLATE_PADDING_Y = 6;
export const LOGBOOK_PLATE_CAP_HEIGHT_RATIO = 700 / 1000;
