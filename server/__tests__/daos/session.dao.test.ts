import SessionDAO from "@/daos/session.dao";

import { tokenHelper } from "@/helpers/token.helper";

import { resetDatabase, runSql } from "@tests/__mocks__/db.mock";
import { seedAccount, seedSession } from "@tests/__mocks__/session.mock";

const setLastSeen = async (token: string, interval: string): Promise<void> => {
  await runSql("UPDATE sessions SET last_seen_at = now() - $2::interval WHERE token_hash = $1", [
    tokenHelper.hashToken(token),
    interval,
  ]);
};

const isFresh = async (token: string): Promise<boolean> => {
  const result = await runSql<{ fresh: boolean }>(
    "SELECT last_seen_at > now() - interval '1 minute' AS fresh FROM sessions WHERE token_hash = $1",
    [tokenHelper.hashToken(token)]
  );
  return result.rows[0]!.fresh;
};

beforeEach(resetDatabase);

describe("SessionDAO.touch", () => {
  it("con una sesión vigente devuelve la cuenta y renueva last_seen_at", async () => {
    const accountId = await seedAccount({ email: "ana@mail.com" });
    const token = await seedSession(accountId);
    await setLastSeen(token, "1 day");

    expect(await SessionDAO.touch(tokenHelper.hashToken(token))).toEqual({
      accountId,
      email: "ana@mail.com",
    });
    expect(await isFresh(token)).toBe(true);
  });

  it("con 29 días sin uso vale y se renueva", async () => {
    const accountId = await seedAccount({ email: "ana@mail.com" });
    const token = await seedSession(accountId);
    await setLastSeen(token, "29 days");

    expect(await SessionDAO.touch(tokenHelper.hashToken(token))).not.toBeNull();
    expect(await isFresh(token)).toBe(true);
  });

  it("con 30 días y 1 minuto sin uso devuelve null y no la toca (RN5)", async () => {
    const accountId = await seedAccount({ email: "ana@mail.com" });
    const token = await seedSession(accountId);
    await setLastSeen(token, "30 days 1 minute");

    expect(await SessionDAO.touch(tokenHelper.hashToken(token))).toBeNull();
    expect(await isFresh(token)).toBe(false);
  });

  it("con un hash desconocido devuelve null", async () => {
    expect(await SessionDAO.touch(tokenHelper.createToken().hash)).toBeNull();
  });
});
