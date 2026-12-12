import { tokenHelper } from "@/helpers/token.helper";

import { runSql } from "@tests/__mocks__/db.mock";

interface SeedAccountInput {
  email: string;
  passwordHash?: string;
  confirmed?: boolean;
}

interface AccountWithSession {
  accountId: string;
  token: string;
  cookie: string;
}

export const seedAccount = async ({
  email,
  passwordHash = "unused",
  confirmed = true,
}: SeedAccountInput): Promise<string> => {
  const result = await runSql<{ id: string }>(
    "INSERT INTO accounts (email, password_hash, confirmed_at) VALUES ($1, $2, CASE WHEN $3::boolean THEN now() END) RETURNING id",
    [email, passwordHash, confirmed]
  );
  return result.rows[0]!.id;
};

export const seedSession = async (accountId: string): Promise<string> => {
  const { token, hash } = tokenHelper.createToken();
  await runSql("INSERT INTO sessions (token_hash, account_id) VALUES ($1, $2)", [hash, accountId]);
  return token;
};

export const sessionCookie = (token: string): string => `guantera=${token}`;

export const seedAccountWithSession = async (email: string): Promise<AccountWithSession> => {
  const accountId = await seedAccount({ email });
  const token = await seedSession(accountId);
  return { accountId, token, cookie: sessionCookie(token) };
};

export const seedVehicle = async (accountId: string, plate: string): Promise<number> => {
  const result = await runSql<{ id: number }>(
    "WITH a AS (UPDATE accounts SET vehicle_count = vehicle_count + 1 WHERE id = $1 RETURNING id) INSERT INTO vehicles (account_id, plate, request_id) SELECT id, $2, gen_random_uuid() FROM a RETURNING id",
    [accountId, plate]
  );
  return result.rows[0]!.id;
};

export const seedVehicles = async (accountId: string, count: number): Promise<number[]> => {
  const result = await runSql<{ id: number }>(
    "WITH a AS (UPDATE accounts SET vehicle_count = vehicle_count + $2::int WHERE id = $1 RETURNING id) INSERT INTO vehicles (account_id, plate, request_id) SELECT a.id, chr(65 + i) || 'Z ' || lpad(i::text, 3, '0') || ' ZZ', gen_random_uuid() FROM a CROSS JOIN generate_series(0, $2::int - 1) AS i ORDER BY i RETURNING id",
    [accountId, count]
  );
  return result.rows.map((row) => row.id).toSorted((a, b) => a - b);
};

export const seedServicesInAccount = async (accountId: string, count: number): Promise<void> => {
  await runSql(
    "INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents) SELECT v.id, gen_random_uuid(), DATE '2020-01-01' + i, i * 1000, 'Service ' || i, i * 100 FROM vehicles v CROSS JOIN generate_series(1, $2::int) AS i WHERE v.account_id = $1",
    [accountId, count]
  );
};

export const readVehicleCount = async (
  accountId: string
): Promise<{ counter: number; rows: number }> => {
  const result = await runSql<{ counter: number; rows: number }>(
    "SELECT a.vehicle_count::int AS counter, (SELECT count(*)::int FROM vehicles v WHERE v.account_id = a.id) AS rows FROM accounts a WHERE a.id = $1",
    [accountId]
  );
  return result.rows[0]!;
};

export const seedServices = async (vehicleId: number, count: number): Promise<void> => {
  await runSql(
    "INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents) SELECT $1, gen_random_uuid(), DATE '2020-01-01' + i, i * 1000, 'Service ' || i, i * 100 FROM generate_series(1, $2::int) AS i",
    [vehicleId, count]
  );
};

export const seedMileage = async (vehicleId: number, km: number, date: string): Promise<void> => {
  await runSql("UPDATE vehicles SET current_km = $2, current_km_date = $3 WHERE id = $1", [
    vehicleId,
    km,
    date,
  ]);
};

export const seedEmailChange = async (
  accountId: string,
  email: string,
  expiresIn = "24 hours"
): Promise<string> => {
  const { token, hash } = tokenHelper.createToken();
  await runSql(
    "INSERT INTO email_changes (account_id, email, token_hash, expires_at) VALUES ($1, $2, $3, now() + $4::interval)",
    [accountId, email, hash, expiresIn]
  );
  return token;
};

export const seedResetLink = async (accountId: string): Promise<string> => {
  const { token, hash } = tokenHelper.createToken();
  await runSql(
    "UPDATE accounts SET link_purpose = 'reset', link_token_hash = $2, link_expires_at = now() + interval '1 hour' WHERE id = $1",
    [accountId, hash]
  );
  return token;
};
