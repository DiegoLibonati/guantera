const ID_SHAPE = /^[1-9][0-9]*$/;

const parseId = (value: string): number | null => {
  if (!ID_SHAPE.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
};

export const idHelper = { parseId };
