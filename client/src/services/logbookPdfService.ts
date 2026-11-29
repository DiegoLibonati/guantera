import { PDFDocument, StandardFonts } from "pdf-lib";

import type { PDFFont, PDFPage } from "pdf-lib";
import type { CoverPage, LogbookContent, RecordPage } from "@/types/app";

import { wrapText } from "@/helpers/wrapText";

import { texts } from "@/constants/texts";
import {
  LOGBOOK_CONTENT_TOP,
  LOGBOOK_CONTENT_WIDTH,
  LOGBOOK_COVER_PLATE_SIZE,
  LOGBOOK_COVER_SUBTITLE_SIZE,
  LOGBOOK_COVER_TEXT_SIZE,
  LOGBOOK_COVER_TITLE_SIZE,
  LOGBOOK_FOOTER_SIZE,
  LOGBOOK_FOOTER_Y,
  LOGBOOK_HEADING_HEIGHT,
  LOGBOOK_HEADING_SIZE,
  LOGBOOK_LABEL_SIZE,
  LOGBOOK_LINE_HEIGHT_FACTOR,
  LOGBOOK_MARGIN_X,
  LOGBOOK_PAGE_HEIGHT,
  LOGBOOK_PAGE_WIDTH,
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
  bold: PDFFont;
}

interface FittedText {
  size: number;
  lines: string[];
}

const drawCentered = (
  page: PDFPage,
  text: string,
  font: PDFFont,
  size: number,
  y: number
): void => {
  const x = (LOGBOOK_PAGE_WIDTH - font.widthOfTextAtSize(text, size)) / 2;
  page.drawText(text, { x, y, size, font });
};

const drawFooter = (page: PDFPage, footer: string, fonts: Fonts): void => {
  drawCentered(page, footer, fonts.regular, LOGBOOK_FOOTER_SIZE, LOGBOOK_FOOTER_Y);
};

const drawCover = (page: PDFPage, cover: CoverPage, fonts: Fonts): void => {
  drawCentered(page, cover.title, fonts.bold, LOGBOOK_COVER_TITLE_SIZE, 400);
  drawCentered(page, cover.subtitle, fonts.regular, LOGBOOK_COVER_SUBTITLE_SIZE, 368);
  drawCentered(page, cover.plate, fonts.bold, LOGBOOK_COVER_PLATE_SIZE, 320);
  drawCentered(page, cover.downloadedOn, fonts.regular, LOGBOOK_COVER_TEXT_SIZE, 280);
  drawCentered(page, cover.recordCount, fonts.regular, LOGBOOK_COVER_TEXT_SIZE, 260);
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
  });
  page.drawText(value, {
    x: LOGBOOK_VALUE_X,
    y: cursor - LOGBOOK_VALUE_SIZE,
    size: LOGBOOK_VALUE_SIZE,
    font: fonts.regular,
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
    font: fonts.bold,
  });
  cursor -= LOGBOOK_HEADING_HEIGHT;
  cursor = drawRow(page, texts.fieldDate, record.date, cursor, fonts);
  cursor = drawRow(page, texts.fieldKm, record.km, cursor, fonts);
  page.drawText(texts.fieldWorkDone, {
    x: LOGBOOK_MARGIN_X,
    y: cursor - LOGBOOK_LABEL_SIZE,
    size: LOGBOOK_LABEL_SIZE,
    font: fonts.bold,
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
    const fonts: Fonts = {
      regular: await doc.embedFont(StandardFonts.Helvetica),
      bold: await doc.embedFont(StandardFonts.HelveticaBold),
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
