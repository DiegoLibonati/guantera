import type { Me, ServiceRecord } from "@/types/app";
import type { Queryable } from "@/types/db";

import Db from "@/configs/db.config";

interface VehicleRow {
  id: number;
  plate: string;
}

interface MeRow {
  email: string;
  vehicle_id: number | null;
  plate: string | null;
  records: ServiceRecord[];
}

const VehicleDAO = {
  findMe: async (accountId: string, executor: Queryable = Db): Promise<Me | null> => {
    const result = await executor.query<MeRow>(
      `SELECT a.email, v.id AS vehicle_id, v.plate,
        COALESCE((
          SELECT json_agg(json_build_object('id', s.id, 'date', s.date, 'km', s.km, 'workDone', s.work_done, 'costCents', s.cost_cents) ORDER BY s.id)
          FROM services s WHERE s.vehicle_id = v.id
        ), '[]'::json) AS records
      FROM accounts a LEFT JOIN vehicles v ON v.account_id = a.id
      WHERE a.id = $1`,
      [accountId]
    );
    const row = result.rows[0];
    if (!row) return null;
    return {
      email: row.email,
      vehicle:
        row.vehicle_id === null || row.plate === null
          ? null
          : { id: row.vehicle_id, plate: row.plate, records: row.records },
    };
  },

  register: async (
    accountId: string,
    plate: string,
    executor: Queryable = Db
  ): Promise<VehicleRow> => {
    const result = await executor.query<VehicleRow>(
      `INSERT INTO vehicles (account_id, plate) VALUES ($1, $2)
      ON CONFLICT (account_id) DO UPDATE SET plate = EXCLUDED.plate
      RETURNING id, plate`,
      [accountId, plate]
    );
    return result.rows[0]!;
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

  delete: async (vehicleId: number, accountId: string, executor: Queryable = Db): Promise<void> => {
    await executor.query("DELETE FROM vehicles WHERE id = $1 AND account_id = $2", [
      vehicleId,
      accountId,
    ]);
  },
};

export default VehicleDAO;
