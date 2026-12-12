import Db from "@/configs/db.config";

import PasswordService from "@/services/password.service";

import { ENV_NAME_PLACEHOLDER, MESSAGES } from "@/constants/messages.constant";

const password = process.env.LOAD_PASSWORD;

if (password === undefined || password === "") {
  console.error(MESSAGES.envMissing.replace(ENV_NAME_PLACEHOLDER, "LOAD_PASSWORD"));
  process.exit(1);
}

const passwordHash = await PasswordService.hash(password);

await Db.transaction(async (tx) => {
  await tx.query("SET LOCAL statement_timeout = 0");

  await tx.query("DELETE FROM accounts WHERE email LIKE 'carga-%@guantera.test'");

  await tx.query(
    `INSERT INTO accounts (email, password_hash, confirmed_at)
    SELECT 'carga-' || lpad(i::text, 4, '0') || '@guantera.test', $1, now()
    FROM generate_series(0, 999) AS i`,
    [passwordHash]
  );

  await tx.query(
    `WITH v AS (
      INSERT INTO vehicles (account_id, plate, request_id)
      SELECT a.id, chr(65 + j) || 'A ' || lpad(a.n::text, 3, '0') || ' AA', gen_random_uuid()
      FROM (
        SELECT id, substring(email from 7 for 4)::int AS n
        FROM accounts
        WHERE email LIKE 'carga-%@guantera.test'
      ) AS a
      CROSS JOIN LATERAL generate_series(0, CASE WHEN a.n % 2 = 0 THEN 0 ELSE 19 END) AS j
      ORDER BY a.n, j
      RETURNING account_id
    )
    UPDATE accounts a SET vehicle_count = c.n
    FROM (SELECT account_id, count(*) AS n FROM v GROUP BY account_id) AS c
    WHERE a.id = c.account_id`
  );

  await tx.query(
    `INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents)
    SELECT v.id, gen_random_uuid(),
      DATE '2018-01-01' + (k - 1) * CASE WHEN v.big THEN 3 ELSE 20 END,
      k * CASE WHEN v.big THEN 150 ELSE 5000 END,
      CASE WHEN v.big AND k % 5 = 0 THEN 'Cambio de aceite ' ELSE 'Service de la prueba de carga ' END
        || k || ' ' || v.plate,
      1500000
    FROM (
      SELECT v.id, v.plate, substring(a.email from 7 for 4)::int AS n, v.plate LIKE 'TA %' AS big
      FROM vehicles v
      JOIN accounts a ON a.id = v.account_id
      WHERE a.email LIKE 'carga-%@guantera.test'
    ) AS v
    CROSS JOIN LATERAL generate_series(
      1,
      CASE WHEN v.n % 2 = 0 THEN 1 WHEN v.big THEN 1000 ELSE 100 END
    ) AS k`
  );

  await tx.query(
    `UPDATE vehicles v SET current_km = s.km, current_km_date = s.date
    FROM (
      SELECT DISTINCT ON (vehicle_id) vehicle_id, km, date
      FROM services
      WHERE vehicle_id IN (
        SELECT v2.id FROM vehicles v2
        JOIN accounts a ON a.id = v2.account_id
        WHERE a.email LIKE 'carga-%@guantera.test'
      )
      ORDER BY vehicle_id, km DESC, date DESC
    ) s
    WHERE v.id = s.vehicle_id`
  );

  return { commit: true, value: undefined };
});

await Db.close();
