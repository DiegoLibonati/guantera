import { formatDeleteVehicleText } from "@/helpers/formatDeleteVehicleText";

describe("formatDeleteVehicleText", () => {
  it.each([
    [0, "No se puede deshacer."],
    [
      1,
      "También se borra su service. No se puede deshacer. Si querés una copia, descargá la libreta antes.",
    ],
    [
      5,
      "También se borran sus 5 services. No se puede deshacer. Si querés una copia, descargá la libreta antes.",
    ],
    [
      1000,
      "También se borran sus 1.000 services. No se puede deshacer. Si querés una copia, descargá la libreta antes.",
    ],
  ])("should give the text of RN8 for %p services (CL18)", (count, expected) => {
    expect(formatDeleteVehicleText(count)).toBe(expected);
  });
});
