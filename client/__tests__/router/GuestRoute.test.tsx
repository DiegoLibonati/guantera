import { screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { Route, Routes } from "react-router";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";
import type { Me } from "@/types/app";

import { GuestRoute } from "@/router/GuestRoute";

import VehicleService from "@/services/vehicleService";

import { renderWithProvider } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockMe,
  deferred,
} from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const renderRoute = (): RenderResult =>
  renderWithProvider(
    <Routes>
      <Route path="/" element={<p>inicio</p>} />
      <Route element={<GuestRoute />}>
        <Route path="/iniciar-sesion" element={<p>pública</p>} />
      </Route>
    </Routes>,
    ["/iniciar-sesion"]
  );

describe("GuestRoute", () => {
  it("should go to / with a session", async () => {
    mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
    renderRoute();
    expect(await screen.findByText("inicio")).toBeInTheDocument();
  });

  it("should show the public route without a session", async () => {
    mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
    renderRoute();
    expect(await screen.findByText("pública")).toBeInTheDocument();
  });

  it("should show the public route with loadError", async () => {
    mockedService.getMe.mockResolvedValue(apiNetworkError());
    renderRoute();
    expect(await screen.findByText("pública")).toBeInTheDocument();
  });

  it("should show the card loading while it resolves the session (FR-015)", async () => {
    mockedService.getMe.mockReturnValue(deferred<ApiResult<Me>>().promise);
    const { container } = renderRoute();
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    expect(screen.getByText("Guantera")).toBeInTheDocument();
    expect(screen.getByText("Tu libreta de services, siempre a mano.")).toBeInTheDocument();
    expect(container.querySelector(".auth-card__skeleton")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });
});
