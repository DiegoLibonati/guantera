const DIACRITICS = /\p{M}/gu;

const SPACES = /\s+/;

const normalizeSearchText = (text: string): string =>
  text.normalize("NFD").replace(DIACRITICS, "").toLowerCase();

const toSearchTerms = (query: string): string[] =>
  normalizeSearchText(query)
    .split(SPACES)
    .filter((term) => term !== "");

export const searchHelper = { normalizeSearchText, toSearchTerms };
