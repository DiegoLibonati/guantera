import type { GuanteraContext, NoticeContext } from "@/types/contexts";

export type UseGuanteraContext = GuanteraContext;

export type UseNoticeContext = NoticeContext;

export type UseCoarsePointer = boolean;

export interface UseConfirmHistory {
  release: () => Promise<void>;
}

export interface UseRouter {
  goBack: (fallback?: string) => void;
  goHome: () => void;
}
