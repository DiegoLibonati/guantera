const PLATE_FORMATS = [
  /^[A-Z]{2} [0-9]{3} [A-Z]{2}$/,
  /^[A-Z]{3} [0-9]{3}$/,
  /^[A-Z] [0-9]{3} [A-Z]{3}$/,
  /^[0-9]{3} [A-Z]{3}$/,
];

const isNormalizedPlate = (value: string): boolean =>
  PLATE_FORMATS.some((format) => format.test(value));

export const plateHelper = { isNormalizedPlate };
