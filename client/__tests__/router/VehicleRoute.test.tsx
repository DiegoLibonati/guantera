import { act, screen } from "@testing-library/react";
import { Route, Routes, useLocation } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { GuanteraContext } from "@/types/contexts";

import { AccountRoute } from "@/router/AccountRoute";
import { VehicleRoute } from "@/router/VehicleRoute";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import VehicleService from "@/services/vehicleService";

import { renderWithProvider } from "@tests/__mocks__/render.mock";
import { apiHttpError, apiOk, createMockMe } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

let context: GuanteraContext | null = null;

const Home = (): JSX.Element => {
  const location = useLocation();
  return <p>inicio {JSON.stringify(location.state)}</p>;
};

const Protected = (): JSX.Element => {
  context = useGuanteraContext();
  return <p>protegida</p>;
};

const renderRoute = (): RenderResult =>
  renderWithProvider(
    <Routes>
      <Route element={<AccountRoute />}>
        <Route path="/" element={<Home />} />
        <Route element={<VehicleRoute />}>
          <Route path="/x" element={<Protected />} />
        </Route>
      </Route>
    </Routes>,
    ["/x"]
  );

describe("VehicleRoute", () => {
  it("should redirect to the root without a vehicle", async () => {
    mockedService.getMe.mockResolvedValue(apiOk(createMockMe(null)));
    renderRoute();
    expect(await screen.findByText("inicio null")).toBeInTheDocument();
    expect(screen.queryByText("protegida")).not.toBeInTheDocument();
  });

  it("should render the child route with a vehicle", async () => {
    mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
    renderRoute();
    expect(await screen.findByText("protegida")).toBeInTheDocument();
  });

  it("should go to the root with vehicleDeletedElsewhere when the vehicle disappears (RN7)", async () => {
    mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
    mockedService.updatePlate.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
    renderRoute();
    await screen.findByText("protegida");
    await act(async () => {
      await context?.updatePlate("AC 456 DE");
    });
    expect(
      await screen.findByText('inicio {"notice":"vehicleDeletedElsewhere"}')
    ).toBeInTheDocument();
  });
});
