import { mkdtemp, readdir, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import TombstoneService from "@/services/tombstone.service";

import { env } from "@/configs/env.config";

const accountId = "0193b2a4-7c1e-7000-8000-000000000001";

const tempDir = (): Promise<string> => mkdtemp(path.join(os.tmpdir(), "guantera-tombstones-"));

describe("TombstoneService.write", () => {
  it("no crea nada con BACKUP_ENABLED en false", async () => {
    const directory = await tempDir();
    jest.replaceProperty(env, "BACKUP_DIR", directory);
    jest.replaceProperty(env, "BACKUP_ENABLED", false);

    await TombstoneService.write(accountId);

    expect(await readdir(directory)).toEqual([]);
  });

  it("crea el archivo vacío del tombstone, y la carpeta si no estaba", async () => {
    const directory = await tempDir();
    jest.replaceProperty(env, "BACKUP_DIR", directory);
    jest.replaceProperty(env, "BACKUP_ENABLED", true);

    await TombstoneService.write(accountId);

    const file = await stat(path.join(directory, "tombstones", accountId));
    expect(file.isFile()).toBe(true);
    expect(file.size).toBe(0);
  });

  it("lanza si BACKUP_DIR no se puede escribir", async () => {
    const directory = await tempDir();
    const notADirectory = path.join(directory, "archivo");
    await writeFile(notADirectory, "x");
    jest.replaceProperty(env, "BACKUP_DIR", notADirectory);
    jest.replaceProperty(env, "BACKUP_ENABLED", true);

    await expect(TombstoneService.write(accountId)).rejects.toThrow();
  });
});
