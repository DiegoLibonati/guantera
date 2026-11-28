import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";

import type { RenderResult } from "@testing-library/react";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import { VehicleRoute } from "@/router/VehicleRoute";

import { createMockStoredData, seedStoredData } from "@tests/__mocks__/storedData.mock";

const renderRoute = (): RenderResult => {
  return render(
    <MemoryRouter initialEntries={["/x"]}>
      <GuanteraProvider>
        <Routes>
          <Route path="/" element={<p>inicio</p>} />
          <Route element={<VehicleRoute />}>
            <Route path="/x" element={<p>protegida</p>} />
          </Route>
        </Routes>
      </GuanteraProvider>
    </MemoryRouter>
  );
};

describe("VehicleRoute", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("should redirect to the root without stored data", () => {
    renderRoute();
    expect(screen.getByText("inicio")).toBeInTheDocument();
    expect(screen.queryByText("protegida")).not.toBeInTheDocument();
  });

  it("should render the child route with stored data", () => {
    seedStoredData(createMockStoredData());
    renderRoute();
    expect(screen.getByText("protegida")).toBeInTheDocument();
  });

  it("should redirect when another tab removes the data", () => {
    seedStoredData(createMockStoredData());
    renderRoute();
    localStorage.clear();
    act(() => {
      window.dispatchEvent(new StorageEvent("storage", { key: "guantera" }));
    });
    expect(screen.getByText("inicio")).toBeInTheDocument();
  });
});
