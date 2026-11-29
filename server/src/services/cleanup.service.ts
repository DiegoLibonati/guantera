import CleanupDAO from "@/daos/cleanup.dao";

import Db from "@/configs/db.config";

const CleanupService = {
  run: (): Promise<boolean> =>
    Db.transaction<boolean>(async (tx) => {
      const locked = await CleanupDAO.tryLock(tx);
      if (!locked) return { commit: false, value: false };
      await CleanupDAO.deleteExpired(tx);
      return { commit: true, value: true };
    }),
};

export default CleanupService;
