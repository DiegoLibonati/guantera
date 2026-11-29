import { workDoneHelper } from "@/helpers/work_done.helper";

describe("workDoneHelper.isNormalizedWorkDone", () => {
  it.each([
    ["un texto", "Cambio de aceite"],
    ["500 caracteres", "a".repeat(500)],
    ["20 renglones", Array.from({ length: 20 }, () => "a").join("\n")],
    ["un salto de línea", "Cambio\nde correa"],
  ])("acepta %s", (_case, value) => {
    expect(workDoneHelper.isNormalizedWorkDone(value)).toBe(true);
  });

  it.each([
    ["vacío", ""],
    ["un espacio adelante", " Cambio"],
    ["un espacio al final", "Cambio "],
    ["501 caracteres", "a".repeat(501)],
    ["21 renglones", Array.from({ length: 21 }, () => "a").join("\n")],
    ["un emoji", "Cambio \u{1F697}"],
    ["texto en NFD", "Revisión"],
    ["un tabulador", "Cambio\tde aceite"],
    ["un retorno de carro", "Cambio\r\nde aceite"],
  ])("rechaza %s", (_case, value) => {
    expect(workDoneHelper.isNormalizedWorkDone(value)).toBe(false);
  });
});
