import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";

import type { RenderResult } from "@testing-library/react";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import { GuanteraRouter } from "@/router/GuanteraRouter";

import { createMockStoredData, seedStoredData } from "@tests/__mocks__/storedData.mock";

const renderRouter = (initialEntries: string[] = ["/"]): RenderResult => {
  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <GuanteraProvider>
        <GuanteraRouter />
      </GuanteraProvider>
    </MemoryRouter>
  );
};

const plateTitle = "Ingresá la patente de tu vehículo";

describe("GuanteraRouter", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("should show P1 at the root without data", () => {
    renderRouter();
    expect(screen.getByRole("heading", { level: 1, name: plateTitle })).toBeInTheDocument();
  });

  it("should show P2 at the root with data", () => {
    seedStoredData(createMockStoredData());
    renderRouter();
    expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
  });

  it("should redirect any other route to the root", () => {
    renderRouter(["/cualquier-cosa"]);
    expect(screen.getByRole("heading", { level: 1, name: plateTitle })).toBeInTheDocument();
  });

  it("should go from P1 to P2 after registering the plate", async () => {
    renderRouter();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText("Patente"), "ab-123-cd");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toHaveFocus();
    expect(
      screen.getByText(
        "Tus datos se guardan solo en este dispositivo. Descargá la libreta para tener una copia."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cargar service" })).toBeInTheDocument();
  });

  it("should show P1 after deleting the vehicle", async () => {
    seedStoredData(createMockStoredData());
    renderRouter();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" }));
    expect(screen.getByRole("heading", { level: 1, name: plateTitle })).toHaveFocus();
    expect(localStorage.getItem("guantera")).toBeNull();
  });
});
