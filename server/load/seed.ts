import Db from "@/configs/db.config";

import PasswordService from "@/services/password.service";

const password = process.env.LOAD_PASSWORD;

if (password === undefined || password === "") {
  console.error("Falta la variable de entorno LOAD_PASSWORD.");
  process.exit(1);
}

const passwordHash = await PasswordService.hash(password);

await Db.query(
  `INSERT INTO accounts (email, password_hash, confirmed_at)
  SELECT 'carga-' || lpad(i::text, 4, '0') || '@guantera.test', $1, now()
  FROM generate_series(0, 999) AS i
  ON CONFLICT (email) DO NOTHING`,
  [passwordHash]
);

await Db.query(
  `INSERT INTO vehicles (account_id, plate)
  SELECT a.id, 'AA ' || lpad(substring(a.email from 7 for 4)::int::text, 3, '0') || ' AA'
  FROM accounts a
  WHERE a.email LIKE 'carga-%@guantera.test'
  ON CONFLICT (account_id) DO NOTHING`
);

await Db.query(
  `INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents)
  SELECT v.id, gen_random_uuid(), DATE '2018-01-01' + (k - 1) * 20, 5000 * k, 'Service de la prueba de carga ' || k, 1500000
  FROM vehicles v
  JOIN accounts a ON a.id = v.account_id
  CROSS JOIN LATERAL generate_series(
    1,
    CASE WHEN substring(a.email from 7 for 4)::int % 2 = 0 THEN 1 ELSE 100 END
  ) AS k
  WHERE a.email LIKE 'carga-%@guantera.test'
    AND NOT EXISTS (SELECT 1 FROM services s WHERE s.vehicle_id = v.id)`
);

await Db.close();
