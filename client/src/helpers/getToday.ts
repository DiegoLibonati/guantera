const pad = (value: number): string => String(value).padStart(2, "0");

export const getToday = (now: Date = new Date()): string =>
  `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
