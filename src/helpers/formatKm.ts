import { groupThousands } from "@/helpers/groupThousands";

export const formatKm = (km: number): string => `${groupThousands(km)} km`;
