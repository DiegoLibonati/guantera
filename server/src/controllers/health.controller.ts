import type { FastifyReply, FastifyRequest } from "fastify";

import Db from "@/configs/db.config";

const HealthController = {
  check: async (_request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    await Db.query("SELECT 1");
    await reply.code(200).send({ status: "ok" });
  },
};

export default HealthController;
