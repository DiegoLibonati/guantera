import type { GuanteraContext } from "@/types/contexts";

export type UseGuanteraContext = GuanteraContext;

export interface UseRouter {
  goBack: () => void;
  goHome: () => void;
}
