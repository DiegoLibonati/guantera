import type { FastifyReply, FastifyRequest } from "fastify";

import Db from "@/configs/db.config";

import { SUCCESS_STATUS } from "@/constants/codes.constant";

const HealthController = {
  check: async (_request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    await Db.query("SELECT 1");
    await reply.code(SUCCESS_STATUS.ok).send({ status: "ok" });
  },
};

export default HealthController;
