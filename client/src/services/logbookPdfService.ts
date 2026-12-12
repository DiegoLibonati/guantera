import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb } from "pdf-lib";

import type { Color, PDFFont, PDFPage } from "pdf-lib";
import type { CoverPage, LogbookContent, RecordPage } from "@/types/app";

import barlowSemiCondensedBoldTtf from "@/assets/fonts/barlow-semi-condensed-700.ttf?inline";
import interBoldTtf from "@/assets/fonts/inter-700.ttf?inline";
import interRegularTtf from "@/assets/fonts/inter-400.ttf?inline";
import interSemiBoldTtf from "@/assets/fonts/inter-600.ttf?inline";

import { wrapText } from "@/helpers/wrapText";

import { texts } from "@/constants/texts";
import {
  LOGBOOK_ACCENT_RGB,
  LOGBOOK_CONTENT_TOP,
  LOGBOOK_CONTENT_WIDTH,
  LOGBOOK_COVER_LINE_GAP,
  LOGBOOK_COVER_PLATE_SIZE,
  LOGBOOK_COVER_SUBTITLE_SIZE,
  LOGBOOK_COVER_TEXT_SIZE,
  LOGBOOK_COVER_TEXT_Y,
  LOGBOOK_COVER_TITLE_SIZE,
  LOGBOOK_FOOTER_SIZE,
  LOGBOOK_FOOTER_Y,
  LOGBOOK_HEADING_HEIGHT,
  LOGBOOK_HEADING_SIZE,
  LOGBOOK_INK_RGB,
  LOGBOOK_LABEL_SIZE,
  LOGBOOK_LINE_HEIGHT_FACTOR,
  LOGBOOK_MARGIN_X,
  LOGBOOK_PAGE_HEIGHT,
  LOGBOOK_PAGE_WIDTH,
  LOGBOOK_PLATE_BAND_HEIGHT,
  LOGBOOK_PLATE_BORDER_WIDTH,
  LOGBOOK_PLATE_CAP_HEIGHT_RATIO,
  LOGBOOK_PLATE_PADDING_X,
  LOGBOOK_PLATE_PADDING_Y,
  LOGBOOK_PLATE_RADIUS,
  LOGBOOK_ROW_HEIGHT,
  LOGBOOK_VALUE_SIZE,
  LOGBOOK_VALUE_X,
  LOGBOOK_WORK_DONE_LABEL_HEIGHT,
  LOGBOOK_WORK_DONE_MAX_HEIGHT,
  LOGBOOK_WORK_DONE_MAX_SIZE,
  LOGBOOK_WORK_DONE_MIN_SIZE,
  LOGBOOK_WORK_DONE_SIZE_STEP,
} from "@/constants/vars";

interface Fonts {
  regular: PDFFont;
  semiBold: PDFFont;
  bold: PDFFont;
  plate: PDFFont;
}

interface FittedText {
  size: number;
  lines: string[];
}

const toColor = (channels: readonly [number, number, number]): Color =>
  rgb(channels[0] / 255, channels[1] / 255, channels[2] / 255);

const ACCENT = toColor(LOGBOOK_ACCENT_RGB);

const INK = toColor(LOGBOOK_INK_RGB);

const drawCentered = (
  page: PDFPage,
  text: string,
  font: PDFFont,
  size: number,
  y: number,
  color: Color = INK
): void => {
  const x = (LOGBOOK_PAGE_WIDTH - font.widthOfTextAtSize(text, size)) / 2;
  page.drawText(text, { x, y, size, font, color });
};

const roundedRectPath = (width: number, height: number, radius: number): string =>
  [
    `M ${radius} 0`,
    `H ${width - radius}`,
    `A ${radius} ${radius} 0 0 1 ${width} ${radius}`,
    `V ${height - radius}`,
    `A ${radius} ${radius} 0 0 1 ${width - radius} ${height}`,
    `H ${radius}`,
    `A ${radius} ${radius} 0 0 1 0 ${height - radius}`,
    `V ${radius}`,
    `A ${radius} ${radius} 0 0 1 ${radius} 0`,
    "Z",
  ].join(" ");

const topBandPath = (width: number, height: number, radius: number): string =>
  [
    `M 0 ${height}`,
    `V ${radius}`,
    `A ${radius} ${radius} 0 0 1 ${radius} 0`,
    `H ${width - radius}`,
    `A ${radius} ${radius} 0 0 1 ${width} ${radius}`,
    `V ${height}`,
    "Z",
  ].join(" ");

const drawPlate = (page: PDFPage, plate: string, font: PDFFont, baseline: number): void => {
  const size = LOGBOOK_COVER_PLATE_SIZE;
  const width = font.widthOfTextAtSize(plate, size) + 2 * LOGBOOK_PLATE_PADDING_X;
  const height =
    size * LOGBOOK_PLATE_CAP_HEIGHT_RATIO + 2 * LOGBOOK_PLATE_PADDING_Y + LOGBOOK_PLATE_BAND_HEIGHT;
  const x = (LOGBOOK_PAGE_WIDTH - width) / 2;
  const top = baseline - LOGBOOK_PLATE_PADDING_Y + height;
  const bandHeight = LOGBOOK_PLATE_BAND_HEIGHT + LOGBOOK_PLATE_BORDER_WIDTH / 2;
  page.drawSvgPath(topBandPath(width, bandHeight, LOGBOOK_PLATE_RADIUS), {
    x,
    y: top,
    color: ACCENT,
  });
  page.drawSvgPath(roundedRectPath(width, height, LOGBOOK_PLATE_RADIUS), {
    x,
    y: top,
    borderColor: INK,
    borderWidth: LOGBOOK_PLATE_BORDER_WIDTH,
  });
  drawCentered(page, plate, font, size, baseline);
};

const drawFooter = (page: PDFPage, footer: string, fonts: Fonts): void => {
  drawCentered(page, footer, fonts.regular, LOGBOOK_FOOTER_SIZE, LOGBOOK_FOOTER_Y);
};

const drawCover = (page: PDFPage, cover: CoverPage, fonts: Fonts): void => {
  drawCentered(page, cover.title, fonts.plate, LOGBOOK_COVER_TITLE_SIZE, 400, ACCENT);
  drawCentered(page, cover.subtitle, fonts.semiBold, LOGBOOK_COVER_SUBTITLE_SIZE, 368, ACCENT);
  drawPlate(page, cover.plate, fonts.plate, 320);
  [cover.mileage, cover.downloadedOn, cover.recordCount]
    .filter((line) => line !== null)
    .forEach((line, index) => {
      drawCentered(
        page,
        line,
        fonts.regular,
        LOGBOOK_COVER_TEXT_SIZE,
        LOGBOOK_COVER_TEXT_Y - index * LOGBOOK_COVER_LINE_GAP
      );
    });
  drawFooter(page, cover.footer, fonts);
};

const drawRow = (
  page: PDFPage,
  label: string,
  value: string,
  cursor: number,
  fonts: Fonts
): number => {
  page.drawText(label, {
    x: LOGBOOK_MARGIN_X,
    y: cursor - LOGBOOK_VALUE_SIZE,
    size: LOGBOOK_LABEL_SIZE,
    font: fonts.bold,
    color: INK,
  });
  page.drawText(value, {
    x: LOGBOOK_VALUE_X,
    y: cursor - LOGBOOK_VALUE_SIZE,
    size: LOGBOOK_VALUE_SIZE,
    font: fonts.regular,
    color: INK,
  });
  return cursor - LOGBOOK_ROW_HEIGHT;
};

const drawRecordPage = (
  page: PDFPage,
  record: RecordPage,
  workDone: FittedText,
  fonts: Fonts
): void => {
  let cursor = LOGBOOK_CONTENT_TOP;
  page.drawText(record.heading, {
    x: LOGBOOK_MARGIN_X,
    y: cursor - LOGBOOK_HEADING_SIZE,
    size: LOGBOOK_HEADING_SIZE,
    font: fonts.semiBold,
    color: ACCENT,
  });
  cursor -= LOGBOOK_HEADING_HEIGHT;
  cursor = drawRow(page, texts.fieldDate, record.date, cursor, fonts);
  cursor = drawRow(page, texts.fieldKm, record.km, cursor, fonts);
  page.drawText(texts.fieldWorkDone, {
    x: LOGBOOK_MARGIN_X,
    y: cursor - LOGBOOK_LABEL_SIZE,
    size: LOGBOOK_LABEL_SIZE,
    font: fonts.bold,
    color: INK,
  });
  cursor -= LOGBOOK_WORK_DONE_LABEL_HEIGHT;
  const { size, lines } = workDone;
  const lineHeight = size * LOGBOOK_LINE_HEIGHT_FACTOR;
  lines.forEach((line, index) => {
    if (line === "") return;
    page.drawText(line, {
      x: LOGBOOK_MARGIN_X,
      y: cursor - size - index * lineHeight,
      size,
      font: fonts.regular,
      color: INK,
    });
  });
  cursor -= lines.length * lineHeight;
  drawRow(page, texts.fieldCost, record.cost, cursor, fonts);
  drawFooter(page, record.footer, fonts);
};

const LogbookPdfService = {
  fitWorkDoneText: (
    text: string,
    font: PDFFont,
    maxWidth: number,
    maxHeight: number
  ): FittedText => {
    let fitted: FittedText = { size: LOGBOOK_WORK_DONE_MIN_SIZE, lines: [] };
    for (
      let size = LOGBOOK_WORK_DONE_MAX_SIZE;
      size >= LOGBOOK_WORK_DONE_MIN_SIZE;
      size -= LOGBOOK_WORK_DONE_SIZE_STEP
    ) {
      const lines = wrapText(text, maxWidth, (candidate) =>
        font.widthOfTextAtSize(candidate, size)
      );
      fitted = { size, lines };
      if (lines.length * size * LOGBOOK_LINE_HEIGHT_FACTOR <= maxHeight) return fitted;
    }
    return fitted;
  },

  renderLogbookPdf: async (content: LogbookContent): Promise<Uint8Array> => {
    const doc = await PDFDocument.create({ updateMetadata: false });
    doc.registerFontkit(fontkit);
    const fonts: Fonts = {
      regular: await doc.embedFont(interRegularTtf, { subset: false }),
      semiBold: await doc.embedFont(interSemiBoldTtf, { subset: false }),
      bold: await doc.embedFont(interBoldTtf, { subset: false }),
      plate: await doc.embedFont(barlowSemiCondensedBoldTtf, { subset: false }),
    };
    drawCover(doc.addPage([LOGBOOK_PAGE_WIDTH, LOGBOOK_PAGE_HEIGHT]), content.cover, fonts);
    for (const record of content.pages) {
      const workDone = LogbookPdfService.fitWorkDoneText(
        record.workDone,
        fonts.regular,
        LOGBOOK_CONTENT_WIDTH,
        LOGBOOK_WORK_DONE_MAX_HEIGHT
      );
      drawRecordPage(
        doc.addPage([LOGBOOK_PAGE_WIDTH, LOGBOOK_PAGE_HEIGHT]),
        record,
        workDone,
        fonts
      );
    }
    return doc.save();
  },
};

export default LogbookPdfService;
