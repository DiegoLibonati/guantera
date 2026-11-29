import { parseDate } from "@/helpers/parseDate";

const today = "2026-11-28";

describe("parseDate", () => {
  it.each([
    ["28/11/2026", "2026-11-28"],
    ["29/02/2024", "2024-02-29"],
    ["01/01/1900", "1900-01-01"],
    [" 15/03/2026 ", "2026-03-15"],
    ["29/02/2000", "2000-02-29"],
  ])("should accept %p as %p", (raw, expected) => {
    expect(parseDate(raw, today)).toEqual({ ok: true, value: expected });
  });

  it("should reject a future date with dateFuture", () => {
    expect(parseDate("29/11/2026", today)).toEqual({ ok: false, error: "dateFuture" });
  });

  it.each([
    "31/02/2026",
    "15/03/26",
    "31/12/1899",
    "5/3/2026",
    "00/01/2026",
    "15/13/2026",
    "15-03-2026",
    "29/02/2025",
    "29/02/1900",
    "31/04/2026",
    "15/00/2026",
  ])("should reject %p with dateInvalid", (raw) => {
    expect(parseDate(raw, today)).toEqual({ ok: false, error: "dateInvalid" });
  });

  it.each(["", "   "])("should reject %p with dateRequired", (raw) => {
    expect(parseDate(raw, today)).toEqual({ ok: false, error: "dateRequired" });
  });
});
