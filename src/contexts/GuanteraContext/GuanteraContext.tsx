import { createContext } from "react";

import type { GuanteraContext as GuanteraContextT } from "@/types/contexts";

export const GuanteraContext = createContext<GuanteraContextT | null>(null);
