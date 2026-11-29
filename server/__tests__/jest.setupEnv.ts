import { randomBytes } from "node:crypto";
import { mkdtempSync } from "node:fs";
import os from "node:os";
import path from "node:path";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL = "postgres://guantera@127.0.0.1:5433/guantera_test";
process.env.DB_POOL_MAX = "5";
process.env.APP_URL = "http://localhost:3000";
process.env.COOKIE_SECURE = "false";
process.env.TRUST_PROXY_HOPS = "1";
process.env.EMAIL_KEY_SECRET = randomBytes(32).toString("base64");
process.env.SMTP_HOST = "127.0.0.1";
process.env.SMTP_PORT = "1025";
process.env.MAIL_FROM = "Guantera <no-responder@guantera.test>";
process.env.BACKUP_ENABLED = "false";
process.env.BACKUP_DIR = mkdtempSync(path.join(os.tmpdir(), "guantera-backups-"));
