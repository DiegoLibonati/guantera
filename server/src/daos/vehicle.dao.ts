import type { CurrentMileage, Me, Vehicle } from "@/types/app";
import type { Queryable } from "@/types/db";

import Db from "@/configs/db.config";

import { VEHICLES_PAGE_SIZE } from "@/constants/vars.constant";

interface VehicleRow {
  id: number;
  plate: string;
}

const VehicleDAO = {
  findMe: async (accountId: string, page: number, executor: Queryable = Db): Promise<Me | null> => {
    const result = await executor.query<Me>(
      `WITH a AS (
        SELECT id, email, vehicle_count,
          GREATEST(1, ceil(vehicle_count::numeric / $3::int))::int AS page_count
        FROM accounts
        WHERE id = $1
      ), p AS (
        SELECT LEAST($2::int, page_count) AS page FROM a
      )
      SELECT a.email, a.vehicle_count::int AS "vehicleCount", p.page, a.page_count AS "pageCount",
        COALESCE((
          SELECT json_agg(json_build_object(
            'id', v.id,
            'plate', v.plate,
            'recordCount', (SELECT count(*) FROM services s WHERE s.vehicle_id = v.id),
            'lastRecord', (
              SELECT json_build_object('date', s.date, 'km', s.km)
              FROM services s WHERE s.vehicle_id = v.id
              ORDER BY s.date DESC, s.km DESC, s.id DESC
              LIMIT 1
            ),
            'currentMileage', CASE WHEN v.current_km IS NULL THEN NULL
              ELSE json_build_object('km', v.current_km, 'date', v.current_km_date) END
          ) ORDER BY v.id)
          FROM (
            SELECT id, plate, current_km, current_km_date FROM vehicles
            WHERE account_id = a.id
            ORDER BY id
            LIMIT $3::int OFFSET (SELECT (page - 1) * $3::int FROM p)
          ) v
        ), '[]'::json) AS vehicles
      FROM a, p`,
      [accountId, page, VEHICLES_PAGE_SIZE]
    );
    return result.rows[0] ?? null;
  },

  findById: async (
    vehicleId: number,
    accountId: string,
    executor: Queryable = Db
  ): Promise<Vehicle | null> => {
    const result = await executor.query<Vehicle>(
      `SELECT v.id, v.plate,
        CASE WHEN v.current_km IS NULL THEN NULL
          ELSE json_build_object('km', v.current_km, 'date', v.current_km_date) END AS "currentMileage",
        COALESCE((
          SELECT json_agg(json_build_object('id', s.id, 'date', s.date, 'km', s.km, 'workDone', s.work_done, 'costCents', s.cost_cents) ORDER BY s.id)
          FROM services s WHERE s.vehicle_id = v.id
        ), '[]'::json) AS records
      FROM vehicles v
      WHERE v.id = $1 AND v.account_id = $2`,
      [vehicleId, accountId]
    );
    return result.rows[0] ?? null;
  },

  add: async (
    accountId: string,
    plate: string,
    requestId: string,
    maxVehicles: number,
    executor: Queryable = Db
  ): Promise<VehicleRow | null> => {
    const result = await executor.query<VehicleRow>(
      `WITH a AS (
        UPDATE accounts SET vehicle_count = vehicle_count + 1
        WHERE id = $1 AND vehicle_count < $4
        RETURNING id
      )
      INSERT INTO vehicles (account_id, plate, request_id)
      SELECT id, $2, $3 FROM a
      RETURNING id, plate`,
      [accountId, plate, requestId, maxVehicles]
    );
    return result.rows[0] ?? null;
  },

  findByRequestId: async (
    accountId: string,
    requestId: string,
    executor: Queryable = Db
  ): Promise<VehicleRow | null> => {
    const result = await executor.query<VehicleRow>(
      "SELECT id, plate FROM vehicles WHERE account_id = $1 AND request_id = $2",
      [accountId, requestId]
    );
    return result.rows[0] ?? null;
  },

  updatePlate: async (
    vehicleId: number,
    accountId: string,
    plate: string,
    executor: Queryable = Db
  ): Promise<VehicleRow | null> => {
    const result = await executor.query<VehicleRow>(
      "UPDATE vehicles SET plate = $3 WHERE id = $1 AND account_id = $2 RETURNING id, plate",
      [vehicleId, accountId, plate]
    );
    return result.rows[0] ?? null;
  },

  updateMileage: async (
    vehicleId: number,
    accountId: string,
    km: number,
    date: string,
    executor: Queryable = Db
  ): Promise<CurrentMileage | null> => {
    const result = await executor.query<CurrentMileage>(
      `UPDATE vehicles SET current_km = $3, current_km_date = $4
      WHERE id = $1 AND account_id = $2
      RETURNING current_km AS km, current_km_date AS date`,
      [vehicleId, accountId, km, date]
    );
    return result.rows[0] ?? null;
  },

  delete: async (vehicleId: number, accountId: string, executor: Queryable = Db): Promise<void> => {
    await executor.query(
      `WITH d AS (
        DELETE FROM vehicles WHERE id = $1 AND account_id = $2 RETURNING account_id
      )
      UPDATE accounts SET vehicle_count = vehicle_count - 1
      WHERE id IN (SELECT account_id FROM d)`,
      [vehicleId, accountId]
    );
  },
};

export default VehicleDAO;
