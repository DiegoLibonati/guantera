const ROUTE_ID_SHAPE = /^[1-9][0-9]*$/;

export const parseRouteId = (value: string | undefined): number | null => {
  if (value === undefined || !ROUTE_ID_SHAPE.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
};
