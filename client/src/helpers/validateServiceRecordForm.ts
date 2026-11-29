import type {
  ServiceRecordFormErrors,
  ServiceRecordFormResult,
  ServiceRecordFormValues,
} from "@/types/app";

import { parseCost } from "@/helpers/parseCost";
import { parseDate } from "@/helpers/parseDate";
import { parseKm } from "@/helpers/parseKm";
import { validateWorkDone } from "@/helpers/validateWorkDone";

export const validateServiceRecordForm = (
  values: ServiceRecordFormValues,
  todayIso: string
): ServiceRecordFormResult => {
  const date = parseDate(values.date.trim(), todayIso);
  const km = parseKm(values.km.trim());
  const workDone = validateWorkDone(values.workDone.trim());
  const cost = parseCost(values.cost.trim());

  if (date.ok && km.ok && workDone.ok && cost.ok) {
    return {
      ok: true,
      value: { date: date.value, km: km.value, workDone: workDone.value, costCents: cost.value },
    };
  }

  const errors: ServiceRecordFormErrors = {};
  if (!date.ok) errors.date = date.error;
  if (!km.ok) errors.km = km.error;
  if (!workDone.ok) errors.workDone = workDone.error;
  if (!cost.ok) errors.cost = cost.error;
  return { ok: false, errors };
};
