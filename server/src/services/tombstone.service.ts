import { mkdir, open } from "node:fs/promises";
import path from "node:path";

import { env } from "@/configs/env.config";

const syncDirectory = async (directory: string): Promise<void> => {
  if (process.platform === "win32") return;
  const handle = await open(directory, "r");
  try {
    await handle.sync();
  } finally {
    await handle.close();
  }
};

const TombstoneService = {
  write: async (accountId: string): Promise<void> => {
    if (!env.BACKUP_ENABLED) return;
    const directory = path.join(env.BACKUP_DIR, "tombstones");
    await mkdir(directory, { recursive: true });
    const file = await open(path.join(directory, accountId), "w");
    try {
      await file.sync();
    } finally {
      await file.close();
    }
    await syncDirectory(directory);
  },
};

export default TombstoneService;
