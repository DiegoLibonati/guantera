import type {
  Result,
  ServiceRecord,
  ServiceRecordData,
  SessionAccount,
  VehicleRecordsPage,
} from "@/types/app";

import ServiceRecordDAO from "@/daos/service_record.dao";

import { dateHelper } from "@/helpers/date.helper";
import { dbErrorHelper } from "@/helpers/db_error.helper";
import { searchHelper } from "@/helpers/search.helper";
import { workDoneHelper } from "@/helpers/work_done.helper";

import { ERROR_CODES } from "@/constants/codes.constant";

interface CreatedRecord {
  record: ServiceRecord;
  created: boolean;
}

interface RecordsView {
  page: number;
  query: string;
  year: number | null;
}

const isNormalizedData = (data: ServiceRecordData): boolean =>
  dateHelper.isValidServiceDate(data.date) && workDoneHelper.isNormalizedWorkDone(data.workDone);

const ServiceRecordService = {
  create: async (
    account: SessionAccount,
    vehicleId: number,
    requestId: string,
    data: ServiceRecordData
  ): Promise<Result<CreatedRecord>> => {
    if (!isNormalizedData(data)) return { ok: false, code: ERROR_CODES.invalidPayload };
    let outcome: Awaited<ReturnType<typeof ServiceRecordDAO.create>>;
    try {
      outcome = await ServiceRecordDAO.create(vehicleId, account.id, requestId, data);
    } catch (error) {
      if (dbErrorHelper.isForeignKeyViolation(error))
        return { ok: false, code: ERROR_CODES.vehicleNotFound };
      throw error;
    }
    if (!outcome.vehicleFound) return { ok: false, code: ERROR_CODES.vehicleNotFound };
    if (outcome.record !== null) {
      return { ok: true, value: { record: outcome.record, created: outcome.created } };
    }
    const existing = await ServiceRecordDAO.findByRequestId(vehicleId, requestId);
    if (existing === null) return { ok: false, code: ERROR_CODES.vehicleNotFound };
    return { ok: true, value: { record: existing, created: false } };
  },

  search: async (
    account: SessionAccount,
    vehicleId: number,
    { page, query, year }: RecordsView
  ): Promise<Result<VehicleRecordsPage>> => {
    const terms = searchHelper.toSearchTerms(query);
    const found = await ServiceRecordDAO.search(vehicleId, account.id, { page, terms, year });
    if (found === null) return { ok: false, code: ERROR_CODES.vehicleNotFound };
    return { ok: true, value: found };
  },

  get: async (
    account: SessionAccount,
    vehicleId: number,
    serviceId: number
  ): Promise<Result<ServiceRecord>> => {
    const outcome = await ServiceRecordDAO.findById(vehicleId, account.id, serviceId);
    if (!outcome.vehicleFound) return { ok: false, code: ERROR_CODES.vehicleNotFound };
    if (outcome.record === null) return { ok: false, code: ERROR_CODES.serviceNotFound };
    return { ok: true, value: outcome.record };
  },

  update: async (
    account: SessionAccount,
    vehicleId: number,
    serviceId: number,
    data: ServiceRecordData
  ): Promise<Result<ServiceRecord>> => {
    if (!isNormalizedData(data)) return { ok: false, code: ERROR_CODES.invalidPayload };
    const outcome = await ServiceRecordDAO.update(vehicleId, account.id, serviceId, data);
    if (!outcome.vehicleFound) return { ok: false, code: ERROR_CODES.vehicleNotFound };
    if (outcome.record === null) return { ok: false, code: ERROR_CODES.serviceNotFound };
    return { ok: true, value: outcome.record };
  },

  delete: async (
    account: SessionAccount,
    vehicleId: number,
    serviceId: number
  ): Promise<Result<null>> => {
    const vehicleFound = await ServiceRecordDAO.delete(vehicleId, account.id, serviceId);
    if (!vehicleFound) return { ok: false, code: ERROR_CODES.vehicleNotFound };
    return { ok: true, value: null };
  },
};

export default ServiceRecordService;
