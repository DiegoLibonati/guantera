import type { onRequestAsyncHookHandler } from "fastify";
import type { SessionAccount } from "@/types/app";

declare module "fastify" {
  interface FastifyRequest {
    account: SessionAccount | null;
    sessionToken: string | null;
  }

  interface FastifyReply {
    setSessionCookie(token: string): void;
    clearSessionCookie(): void;
  }

  interface FastifyInstance {
    requireSession: onRequestAsyncHookHandler;
  }
}
