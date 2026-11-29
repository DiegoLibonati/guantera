import type { ActivityEvent } from "@/types/app";
import type { Queryable } from "@/types/db";

import Db from "@/configs/db.config";

const ActivityLogDAO = {
  insert: async (
    event: ActivityEvent,
    email: string | null,
    ip: string | null,
    executor: Queryable = Db
  ): Promise<void> => {
    await executor.query("INSERT INTO activity_log (event, email, ip) VALUES ($1, $2, $3)", [
      event,
      email,
      ip,
    ]);
  },
};

export default ActivityLogDAO;
