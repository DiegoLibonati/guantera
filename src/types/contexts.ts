import type { ServiceRecordData, StoredData } from "@/types/app";

export type ActionResult = { ok: true } | { ok: false; reason: "notFound" | "storage" };

export interface GuanteraContext {
  data: StoredData | null;
  registerPlate: (plate: string) => ActionResult;
  updatePlate: (plate: string) => ActionResult;
  deleteVehicle: () => ActionResult;
  addRecord: (record: ServiceRecordData) => ActionResult;
  updateRecord: (id: number, record: ServiceRecordData) => ActionResult;
  deleteRecord: (id: number) => ActionResult;
}
