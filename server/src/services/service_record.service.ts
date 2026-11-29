import type { Result, ServiceRecord, ServiceRecordData, SessionAccount } from "@/types/app";

import ServiceRecordDAO from "@/daos/service_record.dao";

import { dateHelper } from "@/helpers/date.helper";
import { workDoneHelper } from "@/helpers/work_done.helper";

interface CreatedRecord {
  record: ServiceRecord;
  created: boolean;
}

const isNormalizedData = (data: ServiceRecordData): boolean =>
  dateHelper.isValidServiceDate(data.date) && workDoneHelper.isNormalizedWorkDone(data.workDone);

const isForeignKeyViolation = (error: unknown): boolean =>
  typeof error === "object" && error !== null && (error as { code?: unknown }).code === "23503";

const ServiceRecordService = {
  create: async (
    account: SessionAccount,
    vehicleId: number,
    requestId: string,
    data: ServiceRecordData
  ): Promise<Result<CreatedRecord>> => {
    if (!isNormalizedData(data)) return { ok: false, code: "invalidPayload" };
    let outcome: Awaited<ReturnType<typeof ServiceRecordDAO.create>>;
    try {
      outcome = await ServiceRecordDAO.create(vehicleId, account.id, requestId, data);
    } catch (error) {
      if (isForeignKeyViolation(error)) return { ok: false, code: "vehicleNotFound" };
      throw error;
    }
    if (!outcome.vehicleFound) return { ok: false, code: "vehicleNotFound" };
    if (outcome.record !== null) {
      return { ok: true, value: { record: outcome.record, created: outcome.created } };
    }
    const existing = await ServiceRecordDAO.findByRequestId(vehicleId, requestId);
    if (existing === null) return { ok: false, code: "vehicleNotFound" };
    return { ok: true, value: { record: existing, created: false } };
  },

  update: async (
    account: SessionAccount,
    vehicleId: number,
    serviceId: number,
    data: ServiceRecordData
  ): Promise<Result<ServiceRecord>> => {
    if (!isNormalizedData(data)) return { ok: false, code: "invalidPayload" };
    const outcome = await ServiceRecordDAO.update(vehicleId, account.id, serviceId, data);
    if (!outcome.vehicleFound) return { ok: false, code: "vehicleNotFound" };
    if (outcome.record === null) return { ok: false, code: "serviceNotFound" };
    return { ok: true, value: outcome.record };
  },

  delete: async (
    account: SessionAccount,
    vehicleId: number,
    serviceId: number
  ): Promise<Result<null>> => {
    const vehicleFound = await ServiceRecordDAO.delete(vehicleId, account.id, serviceId);
    if (!vehicleFound) return { ok: false, code: "vehicleNotFound" };
    return { ok: true, value: null };
  },
};

export default ServiceRecordService;
