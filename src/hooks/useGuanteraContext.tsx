import { useContext } from "react";

import type { UseGuanteraContext } from "@/types/hooks";

import { GuanteraContext } from "@/contexts/GuanteraContext/GuanteraContext";

export const useGuanteraContext = (): UseGuanteraContext => {
  const context = useContext(GuanteraContext);
  if (!context) throw new Error("useGuanteraContext tiene que usarse dentro de GuanteraProvider");
  return context;
};
