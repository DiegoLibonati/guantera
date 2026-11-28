import { normalizeWorkDone } from "@/helpers/normalizeWorkDone";

describe("normalizeWorkDone", () => {
  it("should compose to NFC", () => {
    expect(normalizeWorkDone("é")).toBe("é");
  });

  it("should replace tabs with spaces", () => {
    expect(normalizeWorkDone("a\tb")).toBe("a b");
  });

  it("should keep line breaks", () => {
    expect(normalizeWorkDone("a\nb")).toBe("a\nb");
  });
});
