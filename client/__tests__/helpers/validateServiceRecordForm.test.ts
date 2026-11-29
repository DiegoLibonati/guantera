import { validateServiceRecordForm } from "@/helpers/validateServiceRecordForm";

const today = "2026-11-28";

describe("validateServiceRecordForm", () => {
  it("should build the record with valid values", () => {
    expect(
      validateServiceRecordForm(
        {
          date: "15/03/2026",
          km: "45000",
          workDone: "Cambio de aceite y filtro de aceite",
          cost: "85000",
        },
        today
      )
    ).toEqual({
      ok: true,
      value: {
        date: "2026-03-15",
        km: 45000,
        workDone: "Cambio de aceite y filtro de aceite",
        costCents: 8500000,
      },
    });
  });

  it("should use null for an empty cost", () => {
    const result = validateServiceRecordForm(
      { date: "15/03/2026", km: "45000", workDone: "Rotación", cost: "" },
      today
    );
    expect(result).toEqual({
      ok: true,
      value: { date: "2026-03-15", km: 45000, workDone: "Rotación", costCents: null },
    });
  });

  it("should return the three required errors at once", () => {
    expect(validateServiceRecordForm({ date: "", km: "", workDone: "", cost: "" }, today)).toEqual({
      ok: false,
      errors: { date: "dateRequired", km: "kmRequired", workDone: "workDoneRequired" },
    });
  });

  it("should return one error per field", () => {
    expect(
      validateServiceRecordForm(
        { date: "29/11/2026", km: "45,5", workDone: "🚗", cost: "85000,555" },
        today
      )
    ).toEqual({
      ok: false,
      errors: {
        date: "dateFuture",
        km: "kmInvalid",
        workDone: "workDoneUnsupportedCharacters",
        cost: "costInvalid",
      },
    });
  });

  it("should trim every value before validating", () => {
    expect(
      validateServiceRecordForm(
        { date: " 15/03/2026 ", km: " 45.000 ", workDone: "  Rotación  ", cost: " $ 0 " },
        today
      )
    ).toEqual({
      ok: true,
      value: { date: "2026-03-15", km: 45000, workDone: "Rotación", costCents: 0 },
    });
  });
});
