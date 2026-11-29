export interface Env {
  NODE_ENV: "development" | "production" | "test";
  PORT: number;
  DATABASE_URL: string;
  DB_POOL_MAX: number;
  APP_URL: string;
  COOKIE_SECURE: boolean;
  TRUST_PROXY_HOPS: number;
  EMAIL_KEY_SECRET: Buffer;
  SMTP_HOST: string;
  SMTP_PORT: number;
  SMTP_SECURE: boolean;
  SMTP_USER: string | null;
  SMTP_PASSWORD: string | null;
  MAIL_FROM: string;
  BACKUP_ENABLED: boolean;
  BACKUP_DIR: string;
}
