import { groupThousands } from "@/helpers/groupThousands";

import { texts } from "@/constants/texts";

export const formatFilterCount = (shown: number, total: number): string =>
  total === 1
    ? texts.filterCountOne
    : texts.filterCount(groupThousands(shown), groupThousands(total));
