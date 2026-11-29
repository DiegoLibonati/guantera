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
    "INSERT INTO vehicles (account_id, plate) VALUES ($1, $2) RETURNING id",
    [accountId, plate]
  );
  return result.rows[0]!.id;
};

export const seedServices = async (vehicleId: number, count: number): Promise<void> => {
  await runSql(
    "INSERT INTO services (vehicle_id, request_id, date, km, work_done, cost_cents) SELECT $1, gen_random_uuid(), DATE '2020-01-01' + i, i * 1000, 'Service ' || i, i * 100 FROM generate_series(1, $2::int) AS i",
    [vehicleId, count]
  );
};
