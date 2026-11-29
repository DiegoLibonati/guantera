import ActivityLogDAO from "@/daos/activity_log.dao";

import { resetDatabase, runSql } from "@tests/__mocks__/db.mock";

interface Row {
  event: string;
  email: string | null;
  ip: string | null;
  recent: boolean;
}

const readLog = async (): Promise<Row[]> => {
  const result = await runSql<Row>(
    "SELECT event, email, host(ip) AS ip, at > now() - interval '1 minute' AS recent FROM activity_log ORDER BY id"
  );
  return result.rows;
};

beforeEach(resetDatabase);

describe("ActivityLogDAO.insert", () => {
  it("guarda el evento, el email, la IP y la hora", async () => {
    await ActivityLogDAO.insert("login_failed", "ana@mail.com", "127.0.0.1");

    expect(await readLog()).toEqual([
      { event: "login_failed", email: "ana@mail.com", ip: "127.0.0.1", recent: true },
    ]);
  });

  it("guarda también sin email ni IP", async () => {
    await ActivityLogDAO.insert("error", null, null);

    expect(await readLog()).toEqual([{ event: "error", email: null, ip: null, recent: true }]);
  });
});
