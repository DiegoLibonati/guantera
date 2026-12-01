import { useContext } from "react";

import type { UseNoticeContext } from "@/types/hooks";

import { NoticeContext } from "@/contexts/NoticeContext/NoticeContext";

export const useNoticeContext = (): UseNoticeContext => {
  const context = useContext(NoticeContext);
  if (!context) throw new Error("useNoticeContext tiene que usarse dentro de NoticeProvider");
  return context;
};
