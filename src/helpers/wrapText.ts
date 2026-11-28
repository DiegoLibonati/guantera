const splitByCharacters = (
  word: string,
  maxWidth: number,
  measure: (text: string) => number
): string[] => {
  const chunks: string[] = [];
  let chunk = "";
  for (const character of word) {
    const candidate = chunk + character;
    if (chunk === "" || measure(candidate) <= maxWidth) {
      chunk = candidate;
    } else {
      chunks.push(chunk);
      chunk = character;
    }
  }
  chunks.push(chunk);
  return chunks;
};

const wrapLogicalLine = (
  line: string,
  maxWidth: number,
  measure: (text: string) => number
): string[] => {
  const lines: string[] = [];
  let current: string | null = null;
  for (const word of line.split(" ")) {
    const candidate: string = current === null ? word : `${current} ${word}`;
    if (measure(candidate) <= maxWidth) {
      current = candidate;
      continue;
    }
    if (current !== null) lines.push(current);
    const chunks = splitByCharacters(word, maxWidth, measure);
    lines.push(...chunks.slice(0, -1));
    current = chunks.at(-1) ?? "";
  }
  lines.push(current ?? "");
  return lines;
};

export const wrapText = (
  text: string,
  maxWidth: number,
  measure: (text: string) => number
): string[] => text.split("\n").flatMap((line) => wrapLogicalLine(line, maxWidth, measure));
