import { randomBytes } from "node:crypto";

import { loadEnv } from "@/configs/env.config";

const secret = randomBytes(32).toString("base64");

const requiredVars = (): NodeJS.ProcessEnv => ({
  DATABASE_URL: "postgres://guantera@db:5432/guantera",
  APP_URL: "https://guantera.com",
  EMAIL_KEY_SECRET: secret,
  SMTP_HOST: "smtp.guantera.com",
  MAIL_FROM: "Guantera <no-responder@guantera.com>",
});

describe("loadEnv", () => {
  it("usa los valores por defecto con solo las variables obligatorias", () => {
    const env = loadEnv(requiredVars());

    expect(env).toEqual({
      NODE_ENV: "production",
      PORT: 4000,
      DATABASE_URL: "postgres://guantera@db:5432/guantera",
      DB_POOL_MAX: 10,
      APP_URL: "https://guantera.com",
      COOKIE_SECURE: true,
      TRUST_PROXY_HOPS: 2,
      EMAIL_KEY_SECRET: Buffer.from(secret, "base64"),
      SMTP_HOST: "smtp.guantera.com",
      SMTP_PORT: 587,
      SMTP_SECURE: false,
      SMTP_USER: null,
      SMTP_PASSWORD: null,
      MAIL_FROM: "Guantera <no-responder@guantera.com>",
      BACKUP_ENABLED: false,
      BACKUP_DIR: "/backups",
    });
  });

  it("devuelve EMAIL_KEY_SECRET decodificado como Buffer", () => {
    const env = loadEnv(requiredVars());

    expect(Buffer.isBuffer(env.EMAIL_KEY_SECRET)).toBe(true);
    expect(env.EMAIL_KEY_SECRET).toHaveLength(32);
  });

  it("lee los valores que llegan", () => {
    const env = loadEnv({
      ...requiredVars(),
      NODE_ENV: "development",
      PORT: "4100",
      DB_POOL_MAX: "5",
      COOKIE_SECURE: "false",
      TRUST_PROXY_HOPS: "1",
      SMTP_PORT: "1025",
      SMTP_SECURE: "true",
      SMTP_USER: "usuario",
      SMTP_PASSWORD: "clave",
      BACKUP_ENABLED: "true",
      BACKUP_DIR: "/copias",
    });

    expect(env).toMatchObject({
      NODE_ENV: "development",
      PORT: 4100,
      DB_POOL_MAX: 5,
      COOKIE_SECURE: false,
      TRUST_PROXY_HOPS: 1,
      SMTP_PORT: 1025,
      SMTP_SECURE: true,
      SMTP_USER: "usuario",
      SMTP_PASSWORD: "clave",
      BACKUP_ENABLED: true,
      BACKUP_DIR: "/copias",
    });
  });

  it("toma una variable vacía como ausente", () => {
    const env = loadEnv({ ...requiredVars(), PORT: "", SMTP_USER: "", BACKUP_ENABLED: "" });

    expect(env.PORT).toBe(4000);
    expect(env.SMTP_USER).toBeNull();
    expect(env.BACKUP_ENABLED).toBe(false);
  });

  it.each(["DATABASE_URL", "APP_URL", "EMAIL_KEY_SECRET", "SMTP_HOST", "MAIL_FROM"])(
    "lanza un error que nombra %s si falta",
    (name) => {
      const source = Object.fromEntries(
        Object.entries(requiredVars()).filter(([key]) => key !== name)
      );

      expect(() => loadEnv(source)).toThrow(name);
    }
  );

  it.each([
    ["PORT", "abc"],
    ["COOKIE_SECURE", "si"],
    ["NODE_ENV", "staging"],
    ["EMAIL_KEY_SECRET", randomBytes(31).toString("base64")],
    ["APP_URL", "guantera.com"],
    ["APP_URL", "https://guantera.com/"],
    ["APP_URL", "https://guantera.com/app"],
  ])("rechaza %s con el valor %s", (name, value) => {
    expect(() => loadEnv({ ...requiredVars(), [name]: value })).toThrow(name);
  });
});
