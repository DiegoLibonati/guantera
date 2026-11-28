import type { JSX } from "react";

import HomePage from "@/pages/HomePage/HomePage";
import PlatePage from "@/pages/PlatePage/PlatePage";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

export const RootRoute = (): JSX.Element => {
  const { data } = useGuanteraContext();
  return data ? <HomePage /> : <PlatePage />;
};
