import fontkit from "@pdf-lib/fontkit";
import {
  decodePDFRawStream,
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFRef,
} from "pdf-lib";

import type { PDFFont, PDFObject } from "pdf-lib";
import type { ServiceRecord, Vehicle } from "@/types/app";

import interBoldTtf from "@/assets/fonts/inter-700.ttf?inline";
import interRegularTtf from "@/assets/fonts/inter-400.ttf?inline";

import LogbookPdfService from "@/services/logbookPdfService";

import { buildLogbookContent } from "@/helpers/buildLogbookContent";
import { validateWorkDone } from "@/helpers/validateWorkDone";

import {
  SUPPORTED_CODE_POINT_RANGES,
  SUPPORTED_EXTRA_CODE_POINTS,
} from "@/constants/supportedCharacters";
import {
  LOGBOOK_CONTENT_WIDTH,
  LOGBOOK_PAGE_WIDTH,
  LOGBOOK_LINE_HEIGHT_FACTOR,
  LOGBOOK_WORK_DONE_MAX_HEIGHT,
  LOGBOOK_WORK_DONE_MAX_SIZE,
  LOGBOOK_WORK_DONE_MIN_SIZE,
} from "@/constants/vars";

import { createMockVehicle } from "@tests/__mocks__/vehicle.mock";

interface TextBlock {
  color: [number, number, number];
  font: string;
  size: number;
}

const today = "2026-11-28";

const ACCENT: [number, number, number] = [11 / 255, 58 / 255, 142 / 255];
const INK: [number, number, number] = [17 / 255, 20 / 255, 24 / 255];

const createRecords = (count: number): ServiceRecord[] =>
  Array.from({ length: count }, (_, index) => ({
    id: index + 1,
    date: "2026-01-01",
    km: 5000 + index * 5000,
    workDone: "Cambio de aceite y filtro de aceite\nRevisión de frenos y luces",
    costCents: index % 3 === 0 ? null : 8500000 + index * 100,
  }));

const withRecords = (records: ServiceRecord[]): Vehicle => ({
  id: 42,
  plate: "AB 123 CD",
  currentMileage: null,
  records,
});

const render = async (data: Vehicle): Promise<PDFDocument> => {
  const bytes = await LogbookPdfService.renderLogbookPdf(buildLogbookContent(data, today));
  return PDFDocument.load(bytes, { updateMetadata: false });
};

const lookup = (doc: PDFDocument, value: PDFObject | undefined): PDFObject | undefined =>
  value instanceof PDFRef ? doc.context.lookup(value) : value;

const pageContent = (doc: PDFDocument, index: number): string => {
  const contents = lookup(doc, doc.getPage(index).node.get(PDFName.of("Contents")));
  const streams =
    contents instanceof PDFArray ? contents.asArray().map((item) => lookup(doc, item)) : [contents];
  return streams
    .map((stream) =>
      stream instanceof PDFRawStream
        ? Buffer.from(decodePDFRawStream(stream).decode()).toString("latin1")
        : ""
    )
    .join("\n");
};

const fontNameOf = (doc: PDFDocument, pageIndex: number, key: string): string => {
  const resources = lookup(doc, doc.getPage(pageIndex).node.get(PDFName.of("Resources")));
  if (!(resources instanceof PDFDict)) return "";
  const fonts = lookup(doc, resources.get(PDFName.of("Font")));
  if (!(fonts instanceof PDFDict)) return "";
  const font = lookup(doc, fonts.get(PDFName.of(key)));
  if (!(font instanceof PDFDict)) return "";
  return font.get(PDFName.of("BaseFont"))?.toString() ?? "";
};

const textBlocks = (doc: PDFDocument, pageIndex: number): TextBlock[] =>
  [
    ...pageContent(doc, pageIndex).matchAll(
      /BT\s+([\d.]+) ([\d.]+) ([\d.]+) rg\s+\/(\S+) ([\d.]+) Tf/g
    ),
  ].map((match) => ({
    color: [Number(match[1]), Number(match[2]), Number(match[3])],
    font: fontNameOf(doc, pageIndex, match[4] ?? ""),
    size: Number(match[5]),
  }));

interface PlacedText {
  font: string;
  size: number;
  x: number;
  y: number;
}

const placedTexts = (doc: PDFDocument, pageIndex: number): PlacedText[] =>
  [
    ...pageContent(doc, pageIndex).matchAll(
      /\/(\S+) ([\d.]+) Tf\s+[\d.]+ TL\s+1 0 0 1 ([\d.]+) ([\d.]+) Tm/g
    ),
  ].map((match) => ({
    font: fontNameOf(doc, pageIndex, match[1] ?? ""),
    size: Number(match[2]),
    x: Number(match[3]),
    y: Number(match[4]),
  }));

const expectColor = (
  actual: [number, number, number],
  expected: [number, number, number]
): void => {
  actual.forEach((value, index) => {
    expect(value).toBeCloseTo(expected[index] ?? -1, 4);
  });
};

const blockOfSize = (blocks: TextBlock[], size: number): TextBlock => {
  const block = blocks.find((item) => item.size === size);
  if (!block) throw new Error(`sin texto de ${size} pt`);
  return block;
};

const embeddedFonts = (doc: PDFDocument): { names: string[]; withFontFile2: number } => {
  const names: string[] = [];
  let withFontFile2 = 0;
  for (const [, object] of doc.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFDict)) continue;
    const type = object.get(PDFName.of("Type"));
    if (type === PDFName.of("Font")) {
      const baseFont = object.get(PDFName.of("BaseFont"));
      if (baseFont) names.push(baseFont.toString());
    }
    if (type === PDFName.of("FontDescriptor") && object.get(PDFName.of("FontFile2"))) {
      withFontFile2 += 1;
    }
  }
  return { names, withFontFile2 };
};

const supportedCodePoints = (): number[] => {
  const codePoints: number[] = [];
  for (const [start, end] of SUPPORTED_CODE_POINT_RANGES) {
    for (let codePoint = start; codePoint <= end; codePoint += 1) codePoints.push(codePoint);
  }
  return [...codePoints, ...SUPPORTED_EXTRA_CODE_POINTS].filter((codePoint) => codePoint !== 0x0a);
};

let interRegular: PDFFont;
let interBold: PDFFont;
let widest = "";

const adverseTexts = (): string[] => {
  const wordLength = Math.floor(
    LOGBOOK_CONTENT_WIDTH / interRegular.widthOfTextAtSize(widest, LOGBOOK_WORK_DONE_MIN_SIZE)
  );
  const word = widest.repeat(wordLength);
  const words: string[] = [];
  while ((words.length + 1) * (wordLength + 1) <= 480) words.push(word);
  return [
    widest.repeat(500),
    widest + "\n".repeat(19) + widest.repeat(480),
    widest + "\n".repeat(19) + words.join(" "),
    Array.from({ length: 20 }, () => widest.repeat(24)).join("\n"),
  ];
};

beforeAll(async () => {
  const doc = await PDFDocument.create({ updateMetadata: false });
  doc.registerFontkit(fontkit);
  interRegular = await doc.embedFont(interRegularTtf, { subset: false });
  interBold = await doc.embedFont(interBoldTtf, { subset: false });
  widest = supportedCodePoints()
    .map((codePoint) => String.fromCodePoint(codePoint))
    .filter((text) => text.trim() !== "")
    .reduce((current, text) =>
      interRegular.widthOfTextAtSize(text, 10) > interRegular.widthOfTextAtSize(current, 10)
        ? text
        : current
    );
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
      const doc = await render(createMockVehicle());
      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        expect(width).toBeCloseTo(419.53);
        expect(height).toBeCloseTo(595.28);
      }
    });
  });

  describe("metadata", () => {
    it("should not have metadata", async () => {
      const doc = await render(createMockVehicle());
      expect(doc.getTitle()).toBeUndefined();
      expect(doc.getAuthor()).toBeUndefined();
      expect(doc.getProducer()).toBeUndefined();
      expect(doc.getCreator()).toBeUndefined();
      expect(doc.getCreationDate()).toBeUndefined();
      expect(doc.getModificationDate()).toBeUndefined();
    });

    it("should produce the same bytes for the same content", async () => {
      const content = buildLogbookContent(createMockVehicle(), today);
      const first = await LogbookPdfService.renderLogbookPdf(content);
      const second = await LogbookPdfService.renderLogbookPdf(content);
      expect(Buffer.from(first).equals(Buffer.from(second))).toBe(true);
    });
  });

  describe("fonts (RN16, CA35)", () => {
    it("should embed Inter and Barlow Semi Condensed as TrueType files, without Helvetica", async () => {
      const doc = await render(createMockVehicle());
      const { names, withFontFile2 } = embeddedFonts(doc);
      expect(names.some((name) => name.includes("Inter-Regular"))).toBe(true);
      expect(names.some((name) => name.includes("Inter-SemiBold"))).toBe(true);
      expect(names.some((name) => name.includes("Inter-Bold"))).toBe(true);
      expect(names.some((name) => name.includes("BarlowSemiCondensed-Bold"))).toBe(true);
      expect(names.some((name) => name.includes("Newsreader"))).toBe(false);
      expect(names.some((name) => name.includes("Helvetica"))).toBe(false);
      expect(withFontFile2).toBe(4);
    });

    it("should use the fonts and colors of RN16 on the cover", async () => {
      const doc = await render(createMockVehicle());
      const blocks = textBlocks(doc, 0);
      const title = blockOfSize(blocks, 28);
      const subtitle = blockOfSize(blocks, 16);
      const plate = blockOfSize(blocks, 24);
      const texts = blocks.filter((block) => block.size === 12);
      expect(title.font).toMatch(/BarlowSemiCondensed-Bold/);
      expectColor(title.color, ACCENT);
      expect(subtitle.font).toMatch(/Inter-SemiBold/);
      expectColor(subtitle.color, ACCENT);
      expect(plate.font).toMatch(/BarlowSemiCondensed-Bold/);
      expectColor(plate.color, INK);
      expect(texts).toHaveLength(2);
      for (const text of texts) {
        expect(text.font).toMatch(/Inter-Regular/);
        expectColor(text.color, INK);
      }
      const footer = blockOfSize(blocks, 9);
      expect(footer.font).toMatch(/Inter-Regular/);
      expectColor(footer.color, INK);
    });

    it("should use the fonts and colors of RN16 on each service page", async () => {
      const doc = await render(createMockVehicle());
      const blocks = textBlocks(doc, 1);
      const heading = blockOfSize(blocks, 18);
      expect(heading.font).toMatch(/Inter-SemiBold/);
      expectColor(heading.color, ACCENT);
      const labels = blocks.filter((block) => block.size === 10);
      expect(labels).toHaveLength(4);
      for (const label of labels) {
        expect(label.font).toMatch(/Inter-Bold/);
        expectColor(label.color, INK);
      }
      const values = blocks.filter((block) => block.size === 12 || block.size === 11);
      expect(values.length).toBeGreaterThan(0);
      for (const value of values) {
        expect(value.font).toMatch(/Inter-Regular/);
        expectColor(value.color, INK);
      }
    });

    it("should draw the plate of the cover as a stroked box of 1,5 pt in ink", async () => {
      const doc = await render(createMockVehicle());
      const content = pageContent(doc, 0);
      const stroke = /([\d.]+) ([\d.]+) ([\d.]+) RG/.exec(content);
      expect(stroke).not.toBeNull();
      expectColor([Number(stroke?.[1]), Number(stroke?.[2]), Number(stroke?.[3])], INK);
      expect(content).toMatch(/\b1\.5 w\b/);
      expect(content).toMatch(/\bS\b/);
      expect(content).not.toMatch(/\bB\b/);
    });

    it("should fill the band of the plate in the accent color, before its border", async () => {
      const doc = await render(createMockVehicle());
      const content = pageContent(doc, 0);
      const fill = content.search(/\bf\b/);
      expect(fill).toBeGreaterThan(-1);
      expect(fill).toBeLessThan(content.search(/\bS\b/));
      const colors = [...content.slice(0, fill).matchAll(/([\d.]+) ([\d.]+) ([\d.]+) rg/g)];
      const last = colors.at(-1);
      expect(last).toBeDefined();
      expectColor([Number(last?.[1]), Number(last?.[2]), Number(last?.[3])], ACCENT);
      expect(content.match(/\bf\b/g)).toHaveLength(1);
    });
  });

  describe("current mileage on the cover (RN6 of v9)", () => {
    const withMileage = (): Vehicle =>
      createMockVehicle({ currentMileage: { km: 52300, date: "2026-12-08" } });

    const coverTexts = (doc: PDFDocument): PlacedText[] =>
      placedTexts(doc, 0).filter((text) => text.size === 12);

    const expectCentered = (text: PlacedText, value: string): void => {
      const width = interRegular.widthOfTextAtSize(value, 12);
      expect(text.x).toBeCloseTo((LOGBOOK_PAGE_WIDTH - width) / 2, 3);
    };

    it("should draw three Inter Regular 12 texts in ink under the plate, at 280, 260 and 240", async () => {
      const content = buildLogbookContent(withMileage(), today);
      const doc = await PDFDocument.load(await LogbookPdfService.renderLogbookPdf(content), {
        updateMetadata: false,
      });
      const texts = coverTexts(doc);
      expect(texts.map((text) => text.y)).toEqual([280, 260, 240]);
      for (const text of texts) expect(text.font).toMatch(/Inter-Regular/);
      const blocks = textBlocks(doc, 0).filter((block) => block.size === 12);
      expect(blocks).toHaveLength(3);
      for (const block of blocks) expectColor(block.color, INK);
      expectCentered(texts[0]!, "Kilometraje actual: 52.300 km, al 08/12/2026");
      expectCentered(texts[1]!, "Descargada el 28/11/2026");
      expectCentered(texts[2]!, "3 services registrados");
      const plate = placedTexts(doc, 0).find((text) => text.size === 24);
      expect(plate?.y).toBeGreaterThan(280);
    });

    it("should draw only two texts, at 280 and 260, without current mileage, as in v8", async () => {
      const doc = await render(createMockVehicle({ currentMileage: null }));
      const texts = coverTexts(doc);
      expect(texts.map((text) => text.y)).toEqual([280, 260]);
      expectCentered(texts[0]!, "Descargada el 28/11/2026");
      expectCentered(texts[1]!, "3 services registrados");
    });

    it("should fit the widest line in LOGBOOK_CONTENT_WIDTH, with WinAnsi characters only", () => {
      const line = "Kilometraje actual: 2.000.000 km, al 31/12/2026";
      expect(
        buildLogbookContent(
          createMockVehicle({ currentMileage: { km: 2000000, date: "2026-12-31" } }),
          today
        ).cover.mileage
      ).toBe(line);
      expect(interRegular.widthOfTextAtSize(line, 12)).toBeLessThanOrEqual(LOGBOOK_CONTENT_WIDTH);
      const supported = new Set(supportedCodePoints());
      for (const character of line) {
        expect(supported.has(character.codePointAt(0)!)).toBe(true);
      }
    });

    it("should keep the pages, A5 and the other positions of the cover", async () => {
      const without = await render(createMockVehicle({ currentMileage: null }));
      const doc = await render(withMileage());
      expect(doc.getPageCount()).toBe(without.getPageCount());
      for (const page of doc.getPages()) {
        const { width, height } = page.getSize();
        expect(width).toBeCloseTo(419.53);
        expect(height).toBeCloseTo(595.28);
      }
      const others = (texts: PlacedText[]): PlacedText[] =>
        texts
          .filter((text) => text.size !== 12)
          .map((text) => ({ ...text, font: text.font.replace(/-\d+$/, "") }));
      const withoutFontKeys = (content: string): string =>
        content.replace(/-\d+ ([\d.]+ Tf)/g, " $1");
      expect(others(placedTexts(doc, 0))).toEqual(others(placedTexts(without, 0)));
      for (let index = 1; index < doc.getPageCount(); index += 1) {
        expect(withoutFontKeys(pageContent(doc, index))).toBe(
          withoutFontKeys(pageContent(without, index))
        );
      }
    });

    it("should not have metadata with current mileage", async () => {
      const doc = await render(withMileage());
      expect(doc.getTitle()).toBeUndefined();
      expect(doc.getAuthor()).toBeUndefined();
      expect(doc.getProducer()).toBeUndefined();
      expect(doc.getCreator()).toBeUndefined();
      expect(doc.getCreationDate()).toBeUndefined();
      expect(doc.getModificationDate()).toBeUndefined();
    });
  });

  describe("character set", () => {
    it("should encode every supported character with Inter Regular and Bold", () => {
      const failing = supportedCodePoints().filter((codePoint) => {
        const text = String.fromCodePoint(codePoint);
        try {
          interRegular.encodeText(text);
          interBold.encodeText(text);
          return false;
        } catch {
          return true;
        }
      });
      expect(failing.map((codePoint) => codePoint.toString(16))).toEqual([]);
    });
  });

  describe("adverse texts (RN7 de v1)", () => {
    it("should find a visible widest character", () => {
      expect(widest.trim()).not.toBe("");
    });

    it.each([0, 1, 2, 3])(
      "should fit adverse text %p, built with the widest character of Inter, in its page",
      (index) => {
        const text = adverseTexts()[index] ?? "";
        expect(validateWorkDone(text).ok).toBe(true);
        const { size, lines } = LogbookPdfService.fitWorkDoneText(
          text,
          interRegular,
          LOGBOOK_CONTENT_WIDTH,
          LOGBOOK_WORK_DONE_MAX_HEIGHT
        );
        expect(size).toBeGreaterThanOrEqual(LOGBOOK_WORK_DONE_MIN_SIZE);
        expect(lines.length * size * LOGBOOK_LINE_HEIGHT_FACTOR).toBeLessThanOrEqual(
          LOGBOOK_WORK_DONE_MAX_HEIGHT
        );
        for (const line of lines) {
          expect(interRegular.widthOfTextAtSize(line, size)).toBeLessThanOrEqual(
            LOGBOOK_CONTENT_WIDTH
          );
        }
      }
    );

    it("should render the adverse records in one page each", async () => {
      const records = adverseTexts().map((workDone, index) => ({
        id: index + 1,
        date: "2026-01-01",
        km: index,
        workDone,
        costCents: null,
      }));
      const doc = await render(withRecords(records));
      expect(doc.getPageCount()).toBe(records.length + 1);
    });

    it("should use 11 pt for a common text", () => {
      const { size } = LogbookPdfService.fitWorkDoneText(
        "Cambio de aceite y filtro de aceite",
        interRegular,
        LOGBOOK_CONTENT_WIDTH,
        LOGBOOK_WORK_DONE_MAX_HEIGHT
      );
      expect(size).toBe(LOGBOOK_WORK_DONE_MAX_SIZE);
    });

    it("should return the result of the minimum size when nothing fits", () => {
      const { size, lines } = LogbookPdfService.fitWorkDoneText(
        "a\nb\nc",
        interRegular,
        LOGBOOK_CONTENT_WIDTH,
        1
      );
      expect(size).toBe(LOGBOOK_WORK_DONE_MIN_SIZE);
      expect(lines).toEqual(["a", "b", "c"]);
    });
  });
});
