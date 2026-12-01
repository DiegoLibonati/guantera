const DISPLAY_DATE_SHAPE = /^(\d{2})\/(\d{2})\/(\d{4})$/;

export const toIsoDate = (value: string): string => {
  const match = DISPLAY_DATE_SHAPE.exec(value);
  if (!match) return "";
  const [, day, month, year] = match;
  return `${year ?? ""}-${month ?? ""}-${day ?? ""}`;
};
