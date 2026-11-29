import { buildApp } from "@/app";

import Db from "@/configs/db.config";
import { env } from "@/configs/env.config";
import Mailer from "@/configs/mailer.config";

import CleanupJob from "@/jobs/cleanup.job";

import Migrator from "@/migrations/migrate";

import PasswordService from "@/services/password.service";

const app = buildApp();

const shutdown = async (): Promise<void> => {
  CleanupJob.stop();
  await app.close();
  Mailer.close();
  await Db.close();
};

try {
  await Migrator.migrate();
  await PasswordService.prepare();
  await app.listen({ host: "0.0.0.0", port: env.PORT });
  CleanupJob.start(app.log);
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => {
    void shutdown();
  });
}
