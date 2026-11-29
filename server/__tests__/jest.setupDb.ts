import Db from "@/configs/db.config";
import Migrator from "@/migrations/migrate";

beforeAll(async () => {
  await Migrator.migrate();
});

afterAll(async () => {
  await Db.close();
});
