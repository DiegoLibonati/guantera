import { readFileSync } from "node:fs";
import { join } from "node:path";

const GLOBAL_CSS = readFileSync(join(__dirname, "../../src/styles/global.css"), "utf8");
const INDEX_HTML = readFileSync(join(__dirname, "../../index.html"), "utf8");

const rootBlock = (css: string): string => /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";

describe("global.css", () => {
  it("should declare only the light color scheme on :root, so Chrome's dark theme for sites does not darken Guantera", () => {
    expect(rootBlock(GLOBAL_CSS)).toMatch(/color-scheme:\s*only light;/);
  });

  it("should declare only the light color scheme in the color-scheme meta of index.html", () => {
    expect(INDEX_HTML).toContain('<meta name="color-scheme" content="only light" />');
  });
});
