import { groupThousands } from "@/helpers/groupThousands";

import { texts } from "@/constants/texts";

export const formatCost = (costCents: number | null): string => {
  if (costCents === null) return texts.noCost;
  const pesos = groupThousands(Math.floor(costCents / 100));
  const cents = String(costCents % 100).padStart(2, "0");
  return `$ ${pesos},${cents}`;
};
