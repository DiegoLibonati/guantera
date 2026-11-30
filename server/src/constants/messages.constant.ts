export const ENV_NAME_PLACEHOLDER = "[variable]";

export const MESSAGES = {
  envMissing: "Falta la variable de entorno [variable].",
  envInvalid: "La variable de entorno [variable] no es válida.",
  dbUnavailable: "La base de datos no responde.",
  cleanupFailed: "La limpieza periódica falló.",
  errorNotLogged: "No se pudo registrar el error.",
} as const;

export const PG_CONNECT_TIMEOUT_MESSAGE = "timeout exceeded when trying to connect";
