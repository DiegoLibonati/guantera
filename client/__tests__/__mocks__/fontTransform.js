import { readFileSync } from "node:fs";

const fontTransform = {
  process(_sourceText, sourcePath) {
    const base64 = readFileSync(sourcePath).toString("base64");
    return { code: `module.exports = ${JSON.stringify(`data:font/ttf;base64,${base64}`)};` };
  },
};

export default fontTransform;
