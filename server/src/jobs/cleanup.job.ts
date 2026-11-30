import type { FastifyBaseLogger } from "fastify";

import CleanupService from "@/services/cleanup.service";

import { MESSAGES } from "@/constants/messages.constant";
import { CLEANUP_INTERVAL_MS } from "@/constants/vars.constant";

type JobLogger = Pick<FastifyBaseLogger, "warn">;

let timer: NodeJS.Timeout | null = null;
let running = false;

const tick = (log: JobLogger): void => {
  if (running) return;
  running = true;
  CleanupService.run()
    .catch((error: unknown) => {
      log.warn({ err: error }, MESSAGES.cleanupFailed);
    })
    .finally(() => {
      running = false;
    });
};

const CleanupJob = {
  start: (log: JobLogger): void => {
    CleanupJob.stop();
    timer = setInterval(() => {
      tick(log);
    }, CLEANUP_INTERVAL_MS);
    timer.unref();
  },

  stop: (): void => {
    if (timer !== null) clearInterval(timer);
    timer = null;
  },
};

export default CleanupJob;
