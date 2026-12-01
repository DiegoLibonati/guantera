import { createContext } from "react";

import type { NoticeContext as NoticeContextT } from "@/types/contexts";

export const NoticeContext = createContext<NoticeContextT | null>(null);
