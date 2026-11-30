import { dbErrorHelper } from "@/helpers/db_error.helper";

const PLATE_KEY = "vehicles_account_id_plate_key";

describe("dbErrorHelper.isUniqueViolation", () => {
  it("reconoce el 23505 de la restricción pedida", () => {
    expect(
      dbErrorHelper.isUniqueViolation({ code: "23505", constraint: PLATE_KEY }, PLATE_KEY)
    ).toBe(true);
  });

  it.each([
    ["otra restricción", { code: "23505", constraint: "vehicles_account_id_request_id_key" }],
    ["otro código", { code: "23503", constraint: PLATE_KEY }],
    ["null", null],
    ["un texto", "23505"],
    ["un Error sin code", new Error("boom")],
  ])("no lo reconoce con %s", (_label, error) => {
    expect(dbErrorHelper.isUniqueViolation(error, PLATE_KEY)).toBe(false);
  });
});

describe("dbErrorHelper.isForeignKeyViolation", () => {
  it("reconoce el 23503", () => {
    expect(dbErrorHelper.isForeignKeyViolation({ code: "23503" })).toBe(true);
  });

  it.each([
    ["el 23505", { code: "23505" }],
    ["null", null],
    ["un texto", "23503"],
    ["un Error sin code", new Error("boom")],
  ])("no lo reconoce con %s", (_label, error) => {
    expect(dbErrorHelper.isForeignKeyViolation(error)).toBe(false);
  });
});
