export const ERROR_CODES = {
  invalidFields: "invalidFields",
  invalidPayload: "invalidPayload",
  noSession: "noSession",
  sessionClosed: "sessionClosed",
  invalidCredentials: "invalidCredentials",
  emailNotConfirmed: "emailNotConfirmed",
  wrongPassword: "wrongPassword",
  forbiddenOrigin: "forbiddenOrigin",
  vehicleNotFound: "vehicleNotFound",
  serviceNotFound: "serviceNotFound",
  notFound: "notFound",
  emailTaken: "emailTaken",
  plateTaken: "plateTaken",
  vehicleLimitReached: "vehicleLimitReached",
  linkExpired: "linkExpired",
  unsupportedMediaType: "unsupportedMediaType",
  tooManyAttempts: "tooManyAttempts",
  emailRateLimited: "emailRateLimited",
  internal: "internal",
  emailUnavailable: "emailUnavailable",
  unavailable: "unavailable",
} as const;

export const ERROR_STATUS = {
  [ERROR_CODES.invalidFields]: 400,
  [ERROR_CODES.invalidPayload]: 400,
  [ERROR_CODES.noSession]: 401,
  [ERROR_CODES.sessionClosed]: 401,
  [ERROR_CODES.invalidCredentials]: 401,
  [ERROR_CODES.emailNotConfirmed]: 403,
  [ERROR_CODES.wrongPassword]: 403,
  [ERROR_CODES.forbiddenOrigin]: 403,
  [ERROR_CODES.vehicleNotFound]: 404,
  [ERROR_CODES.serviceNotFound]: 404,
  [ERROR_CODES.notFound]: 404,
  [ERROR_CODES.emailTaken]: 409,
  [ERROR_CODES.plateTaken]: 409,
  [ERROR_CODES.vehicleLimitReached]: 409,
  [ERROR_CODES.linkExpired]: 410,
  [ERROR_CODES.unsupportedMediaType]: 415,
  [ERROR_CODES.tooManyAttempts]: 429,
  [ERROR_CODES.emailRateLimited]: 429,
  [ERROR_CODES.internal]: 500,
  [ERROR_CODES.emailUnavailable]: 503,
  [ERROR_CODES.unavailable]: 503,
} as const;

export const SUCCESS_STATUS = {
  ok: 200,
  created: 201,
  accepted: 202,
  noContent: 204,
} as const;

export const FIELD_CODES = {
  emailRequired: "emailRequired",
  emailInvalid: "emailInvalid",
  passwordRequired: "passwordRequired",
  passwordTooShort: "passwordTooShort",
  passwordTooLong: "passwordTooLong",
  emailUnchanged: "emailUnchanged",
  passwordUnchanged: "passwordUnchanged",
} as const;

export const FASTIFY_INVALID_MEDIA_TYPE_CODE = "FST_ERR_CTP_INVALID_MEDIA_TYPE";

export const FASTIFY_INVALID_PAYLOAD_STATUSES: ReadonlySet<number> = new Set([400, 413]);

export const PG_ERROR_CODES = {
  uniqueViolation: "23505",
  foreignKeyViolation: "23503",
} as const;

export const PG_CONNECTION_EXCEPTION_PREFIX = "08";

export const DB_UNAVAILABLE_CODES: ReadonlySet<string> = new Set([
  "ECONNREFUSED",
  "ENOTFOUND",
  "57P01",
  "57P03",
  "57014",
  "53300",
]);
