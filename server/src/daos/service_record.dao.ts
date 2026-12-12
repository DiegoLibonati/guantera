import type {
  ServiceRecord,
  ServiceRecordData,
  ServiceSearch,
  VehicleRecordsPage,
} from "@/types/app";
import type { Queryable } from "@/types/db";

import Db from "@/configs/db.config";

import { RECORDS_PAGE_SIZE, WORK_DONE_SEARCH_SQL } from "@/constants/vars.constant";

interface RecordRow {
  id: number;
  date: string;
  km: number;
  work_done: string;
  cost_cents: number | null;
}

interface FoundRow {
  vehicle_found: boolean;
  id: number | null;
  date: string | null;
  km: number | null;
  work_done: string | null;
  cost_cents: number | null;
}

interface CreateRow extends FoundRow {
  created: boolean | null;
}

interface CreateOutcome {
  vehicleFound: boolean;
  record: ServiceRecord | null;
  created: boolean;
}

interface FoundOutcome {
  vehicleFound: boolean;
  record: ServiceRecord | null;
}

const toRecord = (row: RecordRow): ServiceRecord => ({
  id: row.id,
  date: row.date,
  km: row.km,
  workDone: row.work_done,
  costCents: row.cost_cents,
});

const toFoundRecord = (row: FoundRow): ServiceRecord | null =>
  row.id === null || row.date === null || row.km === null || row.work_done === null
    ? null
    : toRecord({
        id: row.id,
        date: row.date,
        km: row.km,
        work_done: row.work_done,
        cost_cents: row.cost_cents,
      });

const ServiceRecordDAO = {
  create: async (
    vehicleId: number,
    accountId: string,
    requestId: string,
    data: ServiceRecordData,
    executor: Queryable = Db
  ): Promise<CreateOutcome> => {
    const result = await executor.query<CreateRow>(
      `WITH v AS (
        SELECT id FROM vehicles WHERE id = $1 AND account_id = $2
      ), ins AS (
        INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents)
        SELECT v.id, $3::uuid, $4::date, $5::integer, $6::text, $7::bigint FROM v
        ON CONFLICT (vehicle_id, request_id) DO NOTHING
        RETURNING id, date, km, work_done, cost_cents
      ), raised AS (
        UPDATE vehicles SET current_km = ins.km, current_km_date = ins.date
        FROM ins
        WHERE vehicles.id = $1
          AND (vehicles.current_km IS NULL OR vehicles.current_km < ins.km)
      ), found AS (
        SELECT id, date, km, work_done, cost_cents, true AS created FROM ins
        UNION ALL
        SELECT s.id, s.date, s.km, s.work_done, s.cost_cents, false AS created
        FROM services s WHERE s.vehicle_id IN (SELECT id FROM v) AND s.request_id = $3::uuid
      )
      SELECT EXISTS (SELECT 1 FROM v) AS vehicle_found, f.id, f.date, f.km, f.work_done, f.cost_cents, f.created
      FROM (VALUES (1)) AS one (x)
      LEFT JOIN (SELECT * FROM found ORDER BY created DESC LIMIT 1) f ON true`,
      [vehicleId, accountId, requestId, data.date, data.km, data.workDone, data.costCents]
    );
    const row = result.rows[0]!;
    return {
      vehicleFound: row.vehicle_found,
      record: toFoundRecord(row),
      created: row.created === true,
    };
  },

  search: async (
    vehicleId: number,
    accountId: string,
    { page, terms, year }: ServiceSearch,
    executor: Queryable = Db
  ): Promise<VehicleRecordsPage | null> => {
    const result = await executor.query<VehicleRecordsPage>(
      `WITH v AS (
        SELECT id, plate, current_km, current_km_date FROM vehicles WHERE id = $1 AND account_id = $2
      ), y AS (
        SELECT $4::int AS year
        WHERE EXISTS (
          SELECT 1 FROM services s, v
          WHERE s.vehicle_id = v.id
            AND s.date >= make_date($4::int, 1, 1) AND s.date < make_date($4::int + 1, 1, 1)
        )
      ), m AS (
        SELECT s.id, s.date, s.km, s.work_done, s.cost_cents
        FROM services s, v
        WHERE s.vehicle_id = v.id
          AND (NOT EXISTS (SELECT 1 FROM y)
            OR (s.date >= make_date((SELECT year FROM y), 1, 1)
              AND s.date < make_date((SELECT year FROM y) + 1, 1, 1)))
          AND NOT EXISTS (
            SELECT 1 FROM unnest($5::text[]) AS t (term)
            WHERE strpos(${WORK_DONE_SEARCH_SQL}, t.term) = 0
          )
      ), c AS (
        SELECT count(*)::int AS match_count,
          GREATEST(1, ceil(count(*)::numeric / $6::int))::int AS page_count
        FROM m
      ), p AS (
        SELECT
          CASE WHEN $4::int IS NOT NULL AND NOT EXISTS (SELECT 1 FROM y) THEN 1
            ELSE LEAST($3::int, c.page_count) END AS page,
          c.match_count, c.page_count
        FROM c
      )
      SELECT v.id, v.plate,
        (SELECT count(*)::int FROM services s WHERE s.vehicle_id = v.id) AS "recordCount",
        (
          SELECT json_build_object('date', s.date, 'km', s.km)
          FROM services s WHERE s.vehicle_id = v.id
          ORDER BY s.date DESC, s.km DESC, s.id DESC
          LIMIT 1
        ) AS "lastRecord",
        CASE WHEN v.current_km IS NULL THEN NULL
          ELSE json_build_object('km', v.current_km, 'date', v.current_km_date) END AS "currentMileage",
        COALESCE((
          SELECT json_agg(ys.year ORDER BY ys.year DESC)
          FROM (
            SELECT DISTINCT extract(year FROM s.date)::int AS year
            FROM services s WHERE s.vehicle_id = v.id
          ) ys
        ), '[]'::json) AS years,
        (SELECT year FROM y) AS year,
        p.match_count AS "matchCount", p.page, p.page_count AS "pageCount",
        COALESCE((
          SELECT json_agg(json_build_object(
            'id', r.id, 'date', r.date, 'km', r.km, 'workDone', r.work_done, 'costCents', r.cost_cents
          ) ORDER BY r.date DESC, r.km DESC, r.id DESC)
          FROM (
            SELECT * FROM m
            ORDER BY date DESC, km DESC, id DESC
            LIMIT $6::int OFFSET (SELECT (page - 1) * $6::int FROM p)
          ) r
        ), '[]'::json) AS records
      FROM v, p`,
      [vehicleId, accountId, page, year, terms, RECORDS_PAGE_SIZE]
    );
    return result.rows[0] ?? null;
  },

  findById: async (
    vehicleId: number,
    accountId: string,
    serviceId: number,
    executor: Queryable = Db
  ): Promise<FoundOutcome> => {
    const result = await executor.query<FoundRow>(
      `WITH v AS (
        SELECT id FROM vehicles WHERE id = $1 AND account_id = $2
      )
      SELECT EXISTS (SELECT 1 FROM v) AS vehicle_found, s.id, s.date, s.km, s.work_done, s.cost_cents
      FROM (VALUES (1)) AS one (x)
      LEFT JOIN services s ON s.id = $3 AND s.vehicle_id IN (SELECT id FROM v)`,
      [vehicleId, accountId, serviceId]
    );
    const row = result.rows[0]!;
    return { vehicleFound: row.vehicle_found, record: toFoundRecord(row) };
  },

  findByRequestId: async (
    vehicleId: number,
    requestId: string,
    executor: Queryable = Db
  ): Promise<ServiceRecord | null> => {
    const result = await executor.query<RecordRow>(
      "SELECT id, date, km, work_done, cost_cents FROM services WHERE vehicle_id = $1 AND request_id = $2",
      [vehicleId, requestId]
    );
    const row = result.rows[0];
    return row ? toRecord(row) : null;
  },

  update: async (
    vehicleId: number,
    accountId: string,
    serviceId: number,
    data: ServiceRecordData,
    executor: Queryable = Db
  ): Promise<FoundOutcome> => {
    const result = await executor.query<FoundRow>(
      `WITH v AS (
        SELECT id FROM vehicles WHERE id = $1 AND account_id = $2
        FOR NO KEY UPDATE
      ), u AS (
        UPDATE services s SET date = $4, km = $5, work_done = $6, cost_cents = $7
        FROM (
          SELECT id, km FROM services
          WHERE id = $3 AND vehicle_id IN (SELECT id FROM v)
          FOR UPDATE
        ) old
        WHERE s.id = old.id
        RETURNING s.id, s.date, s.km, s.work_done, s.cost_cents, old.km AS previous_km
      ), raised AS (
        UPDATE vehicles SET current_km = u.km, current_km_date = u.date
        FROM u
        WHERE vehicles.id = $1
          AND u.km <> u.previous_km
          AND (vehicles.current_km IS NULL OR vehicles.current_km < u.km)
      )
      SELECT EXISTS (SELECT 1 FROM v) AS vehicle_found, u.id, u.date, u.km, u.work_done, u.cost_cents
      FROM (VALUES (1)) AS one (x) LEFT JOIN u ON true`,
      [vehicleId, accountId, serviceId, data.date, data.km, data.workDone, data.costCents]
    );
    const row = result.rows[0]!;
    return { vehicleFound: row.vehicle_found, record: toFoundRecord(row) };
  },

  delete: async (
    vehicleId: number,
    accountId: string,
    serviceId: number,
    executor: Queryable = Db
  ): Promise<boolean> => {
    const result = await executor.query<{ vehicle_found: boolean }>(
      `WITH v AS (
        SELECT id FROM vehicles WHERE id = $1 AND account_id = $2
      ), d AS (
        DELETE FROM services WHERE id = $3 AND vehicle_id IN (SELECT id FROM v)
      )
      SELECT EXISTS (SELECT 1 FROM v) AS vehicle_found`,
      [vehicleId, accountId, serviceId]
    );
    return result.rows[0]!.vehicle_found;
  },
};

export default ServiceRecordDAO;
