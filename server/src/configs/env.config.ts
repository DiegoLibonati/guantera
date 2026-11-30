import type { Env } from "@/types/env";

import { ENV_NAME_PLACEHOLDER, MESSAGES } from "@/constants/messages.constant";

const NODE_ENVS: readonly Env["NODE_ENV"][] = ["development", "production", "test"];

const MIN_SECRET_BYTES = 32;

const read = (source: NodeJS.ProcessEnv, name: string): string | undefined => {
  const value = source[name];
  return value === undefined || value === "" ? undefined : value;
};

const invalid = (name: string): Error =>
  new Error(MESSAGES.envInvalid.replace(ENV_NAME_PLACEHOLDER, name));

const readRequired = (source: NodeJS.ProcessEnv, name: string): string => {
  const value = read(source, name);
  if (value === undefined) throw new Error(MESSAGES.envMissing.replace(ENV_NAME_PLACEHOLDER, name));
  return value;
};

const readInteger = (
  source: NodeJS.ProcessEnv,
  name: string,
  fallback: number,
  min: number
): number => {
  const value = read(source, name);
  if (value === undefined) return fallback;
  if (!/^[0-9]+$/.test(value)) throw invalid(name);
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < min) throw invalid(name);
  return parsed;
};

const readBoolean = (source: NodeJS.ProcessEnv, name: string, fallback: boolean): boolean => {
  const value = read(source, name);
  if (value === undefined) return fallback;
  if (value === "true") return true;
  if (value === "false") return false;
  throw invalid(name);
};

const readNodeEnv = (source: NodeJS.ProcessEnv): Env["NODE_ENV"] => {
  const value = read(source, "NODE_ENV") ?? "production";
  const match = NODE_ENVS.find((candidate) => candidate === value);
  if (match === undefined) throw invalid("NODE_ENV");
  return match;
};

const readAppUrl = (source: NodeJS.ProcessEnv): string => {
  const value = readRequired(source, "APP_URL");
  let origin: string;
  try {
    origin = new URL(value).origin;
  } catch {
    throw invalid("APP_URL");
  }
  if (origin !== value) throw invalid("APP_URL");
  return value;
};

const readSecret = (source: NodeJS.ProcessEnv): Buffer => {
  const value = readRequired(source, "EMAIL_KEY_SECRET");
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(value)) throw invalid("EMAIL_KEY_SECRET");
  const decoded = Buffer.from(value, "base64");
  if (decoded.length < MIN_SECRET_BYTES) throw invalid("EMAIL_KEY_SECRET");
  return decoded;
};

export const loadEnv = (source: NodeJS.ProcessEnv): Env => ({
  NODE_ENV: readNodeEnv(source),
  PORT: readInteger(source, "PORT", 4000, 1),
  DATABASE_URL: readRequired(source, "DATABASE_URL"),
  DB_POOL_MAX: readInteger(source, "DB_POOL_MAX", 10, 1),
  APP_URL: readAppUrl(source),
  COOKIE_SECURE: readBoolean(source, "COOKIE_SECURE", true),
  TRUST_PROXY_HOPS: readInteger(source, "TRUST_PROXY_HOPS", 2, 0),
  EMAIL_KEY_SECRET: readSecret(source),
  SMTP_HOST: readRequired(source, "SMTP_HOST"),
  SMTP_PORT: readInteger(source, "SMTP_PORT", 587, 1),
  SMTP_SECURE: readBoolean(source, "SMTP_SECURE", false),
  SMTP_USER: read(source, "SMTP_USER") ?? null,
  SMTP_PASSWORD: read(source, "SMTP_PASSWORD") ?? null,
  MAIL_FROM: readRequired(source, "MAIL_FROM"),
  BACKUP_ENABLED: readBoolean(source, "BACKUP_ENABLED", false),
  BACKUP_DIR: read(source, "BACKUP_DIR") ?? "/backups",
});

export const env: Env = loadEnv(process.env);
