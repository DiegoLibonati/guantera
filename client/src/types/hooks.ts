import type { NoticeKey } from "@/types/app";
import type { GuanteraContext } from "@/types/contexts";

export type UseGuanteraContext = GuanteraContext;

export interface UseArrivalNotice {
  notice: NoticeKey | null;
  clearNotice: () => void;
}

export interface UseRouter {
  goBack: (fallback?: string) => void;
  goHome: () => void;
}
