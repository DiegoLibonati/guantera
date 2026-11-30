import { PG_ERROR_CODES } from "@/constants/codes.constant";

interface PgErrorShape {
  code?: unknown;
  constraint?: unknown;
}

const asPgError = (error: unknown): PgErrorShape | null =>
  typeof error === "object" && error !== null ? error : null;

const isUniqueViolation = (error: unknown, constraint: string): boolean => {
  const pgError = asPgError(error);
  return pgError?.code === PG_ERROR_CODES.uniqueViolation && pgError.constraint === constraint;
};

const isForeignKeyViolation = (error: unknown): boolean =>
  asPgError(error)?.code === PG_ERROR_CODES.foreignKeyViolation;

export const dbErrorHelper = { isUniqueViolation, isForeignKeyViolation };
