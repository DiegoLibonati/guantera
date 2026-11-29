export const normalizeWorkDone = (value: string): string =>
  value.normalize("NFC").replace(/\t/g, " ");
