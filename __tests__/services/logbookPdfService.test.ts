import { PDFDocument, StandardFonts } from "pdf-lib";

import type { PDFFont } from "pdf-lib";
import type { ServiceRecord, StoredData } from "@/types/app";

import LogbookPdfService from "@/services/logbookPdfService";

import { buildLogbookContent } from "@/helpers/buildLogbookContent";
import { validateWorkDone } from "@/helpers/validateWorkDone";

import {
  SUPPORTED_CODE_POINT_RANGES,
  SUPPORTED_EXTRA_CODE_POINTS,
} from "@/constants/supportedCharacters";
import {
  LOGBOOK_CONTENT_WIDTH,
  LOGBOOK_LINE_HEIGHT_FACTOR,
  LOGBOOK_WORK_DONE_MAX_HEIGHT,
} from "@/constants/vars";

import { createMockStoredData } from "@tests/__mocks__/storedData.mock";

const today = "2026-11-28";

const createRecords = (count: number): ServiceRecord[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    date: "2026-01-01",
    km: 5000 + index * 5000,
    workDone: "Cambio de aceite y filtro de aceite\nRevisión de frenos y luces",
    costCents: index % 3 === 0 ? null : 8500000 + index * 100,
  }));

const withRecords = (records: ServiceRecord[]): StoredData => ({
  plate: "AB 123 CD",
  records,
  nextId: records.length + 1,
});

const render = async (data: StoredData): Promise<PDFDocument> => {
  const bytes = await LogbookPdfService.renderLogbookPdf(buildLogbookContent(data, today));
  return PDFDocument.load(bytes, { updateMetadata: false });
};

const supportedCodePoints = (): number[] => {
  const codePoints: number[] = [];
  for (const [start, end] of SUPPORTED_CODE_POINT_RANGES) {
    for (let codePoint = start; codePoint <= end; codePoint += 1) codePoints.push(codePoint);
  }
  return [...codePoints, ...SUPPORTED_EXTRA_CODE_POINTS].filter((codePoint) => codePoint !== 0x0a);
};

const adverseTexts: string[] = [
  "W".repeat(500),
  "@".repeat(500),
  "@" + "\n".repeat(19) + "@".repeat(480),
  "@" + "\n".repeat(19) + Array.from({ length: 19 }, () => "@".repeat(24)).join(" "),
  Array.from({ length: 20 }, () => "@".repeat(24)).join("\n"),
];

let helvetica: PDFFont;
let helveticaBold: PDFFont;

beforeAll(async () => {
  const doc = await PDFDocument.create({ updateMetadata: false });
  helvetica = await doc.embedFont(StandardFonts.Helvetica);
  helveticaBold = await doc.embedFont(StandardFonts.HelveticaBold);
});

describe("logbookPdfService", () => {
  describe("pages", () => {
    it.each([
      [1, 2],
      [3, 4],
      [100, 101],
    ])("should have %p records + 1 = %p pages", async (count, pages) => {
      const doc = await render(withRecords(createRecords(count)));
      expect(doc.getPageCount()).toBe(pages);
    });

    it("should use A5 portrait pages", async () => {
      const doc = await render(createMockStoredData());
      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        expect(width).toBeCloseTo(419.53);
        expect(height).toBeCloseTo(595.28);
      }
    });
  });

  describe("metadata", () => {
    it("should not have metadata", async () => {
      const doc = await render(createMockStoredData());
      expect(doc.getTitle()).toBeUndefined();
      expect(doc.getAuthor()).toBeUndefined();
      expect(doc.getProducer()).toBeUndefined();
      expect(doc.getCreator()).toBeUndefined();
      expect(doc.getCreationDate()).toBeUndefined();
      expect(doc.getModificationDate()).toBeUndefined();
    });

    it("should produce the same bytes for the same content", async () => {
      const content = buildLogbookContent(createMockStoredData(), today);
      const first = await LogbookPdfService.renderLogbookPdf(content);
      const second = await LogbookPdfService.renderLogbookPdf(content);
      expect(Buffer.from(first).equals(Buffer.from(second))).toBe(true);
    });
  });

  describe("character set", () => {
    it("should encode every supported character with Helvetica and Helvetica-Bold", () => {
      const failing = supportedCodePoints().filter((codePoint) => {
        const text = String.fromCodePoint(codePoint);
        try {
          helvetica.encodeText(text);
          helveticaBold.encodeText(text);
          return false;
        } catch {
          return true;
        }
      });
      expect(failing.map((codePoint) => codePoint.toString(16))).toEqual([]);
    });

    it.each(["🚗", "✅", "✓", "→", "★", "Ω", "中"])("should not encode %p", (text) => {
      expect(() => helvetica.encodeText(text)).toThrow();
    });
  });

  describe("adverse texts", () => {
    it.each(adverseTexts.map((text, index) => [index + 1, text]))(
      "should fit adverse text %p in its page at 7 pt or more",
      (_index, text) => {
        expect(validateWorkDone(text).ok).toBe(true);
        const { size, lines } = LogbookPdfService.fitWorkDoneText(
          text,
          helvetica,
          LOGBOOK_CONTENT_WIDTH,
          LOGBOOK_WORK_DONE_MAX_HEIGHT
        );
        expect(size).toBeGreaterThanOrEqual(7);
        expect(lines.length * size * LOGBOOK_LINE_HEIGHT_FACTOR).toBeLessThanOrEqual(
          LOGBOOK_WORK_DONE_MAX_HEIGHT
        );
        for (const line of lines) {
          expect(helvetica.widthOfTextAtSize(line, size)).toBeLessThanOrEqual(
            LOGBOOK_CONTENT_WIDTH
          );
        }
      }
    );

    it("should render the five adverse records in exactly 6 pages", async () => {
      const records = adverseTexts.map((workDone, index) => ({
        id: index + 1,
        date: "2026-01-01",
        km: index,
        workDone,
        costCents: null,
      }));
      const doc = await render(withRecords(records));
      expect(doc.getPageCount()).toBe(6);
    });

    it("should use 11 pt for a common text", () => {
      const { size } = LogbookPdfService.fitWorkDoneText(
        "Cambio de aceite y filtro de aceite",
        helvetica,
        LOGBOOK_CONTENT_WIDTH,
        LOGBOOK_WORK_DONE_MAX_HEIGHT
      );
      expect(size).toBe(11);
    });

    it("should return the 7 pt result when nothing fits", () => {
      const { size, lines } = LogbookPdfService.fitWorkDoneText(
        "a\nb\nc",
        helvetica,
        LOGBOOK_CONTENT_WIDTH,
        1
      );
      expect(size).toBe(7);
      expect(lines).toEqual(["a", "b", "c"]);
    });
  });
});
