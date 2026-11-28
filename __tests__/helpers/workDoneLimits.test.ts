import { workDoneLimits } from "@/helpers/workDoneLimits";

const { countWorkDoneCharacters, countWorkDoneLines, limitWorkDone } = workDoneLimits;

const lines = (count: number, line = "a"): string =>
  Array.from({ length: count }, () => line).join("\n");

describe("workDoneLimits.countWorkDoneCharacters", () => {
  it("should not count leading and trailing spaces", () => {
    expect(countWorkDoneCharacters("  hola  ")).toBe(4);
  });
});

describe("workDoneLimits.countWorkDoneLines", () => {
  it("should count from the first non space character", () => {
    expect(countWorkDoneLines("\n\nhola\nchau")).toBe(2);
  });

  it("should count a trailing line break as a new line", () => {
    expect(countWorkDoneLines("hola\n")).toBe(2);
  });

  it("should count one line for an empty text", () => {
    expect(countWorkDoneLines("")).toBe(1);
  });
});

describe("workDoneLimits.limitWorkDone", () => {
  it("should return the normalized text when it is within the limits", () => {
    expect(limitWorkDone("", "Cambio\tde aceite", "insertText")).toBe("Cambio de aceite");
  });

  it.each(["insertText", "insertLineBreak"])(
    "should keep the previous text when %s exceeds 500 characters",
    (inputType) => {
      const previous = "a".repeat(500);
      expect(limitWorkDone(previous, `${previous}b`, inputType)).toBe(previous);
    }
  );

  it.each(["insertText", "insertLineBreak"])(
    "should keep the previous text when %s exceeds 20 lines",
    (inputType) => {
      const previous = lines(20);
      expect(limitWorkDone(previous, `${previous}\n`, inputType)).toBe(previous);
    }
  );

  it.each(["insertFromPaste", "insertFromDrop", undefined])(
    "should keep the first 500 characters with %p",
    (inputType) => {
      expect(limitWorkDone("", "x".repeat(600), inputType)).toBe("x".repeat(500));
    }
  );

  it("should keep the first 20 lines when pasting 25", () => {
    expect(limitWorkDone("", lines(25), "insertFromPaste")).toBe(lines(20));
  });

  it("should keep 20 lines and then 500 characters", () => {
    const pasted = lines(30, "b".repeat(30));
    const result = limitWorkDone("", pasted, "insertFromPaste");
    expect(result).toBe(lines(20, "b".repeat(30)).slice(0, 500));
    expect(countWorkDoneCharacters(result)).toBe(500);
    expect(countWorkDoneLines(result)).toBe(17);
  });

  it("should keep the leading spaces without counting them", () => {
    const result = limitWorkDone("", `  \n ${"y".repeat(600)}`, "insertFromPaste");
    expect(result).toBe(`  \n ${"y".repeat(500)}`);
  });

  it("should allow 500 characters after leading spaces when typing", () => {
    const next = `   ${"z".repeat(500)}`;
    expect(limitWorkDone(`   ${"z".repeat(499)}`, next, "insertText")).toBe(next);
  });
});
