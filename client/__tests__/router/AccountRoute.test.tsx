import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes, useLocation, useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";
import type { Me } from "@/types/app";

import { AccountRoute } from "@/router/AccountRoute";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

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

const ShowState = (): JSX.Element => {
  const location = useLocation();
  return <p>pública {JSON.stringify(location.state)}</p>;
};

const ListProbe = (): JSX.Element => {
  const { enterMyVehicles } = useGuanteraContext();
  const navigate = useNavigate();
  return (
    <>
      <button
        type="button"
        onClick={() => {
          void enterMyVehicles();
        }}
      >
        entrar
      </button>
      <button
        type="button"
        onClick={() => {
          void navigate("/");
        }}
      >
        ir a la raíz
      </button>
    </>
  );
};

const renderRoute = (path = "/"): RenderResult =>
  renderWithProvider(
    <Routes>
      <Route path="/iniciar-sesion" element={<ShowState />} />
      <Route element={<AccountRoute />}>
        <Route
          path="/"
          element={
            <>
              <p>privada</p>
              <ListProbe />
            </>
          }
        />
        <Route path="/otra" element={<ListProbe />} />
      </Route>
    </Routes>,
    [path]
  );

describe("AccountRoute", () => {
  it("should show Cargando… while getMe has not answered", async () => {
    const pending = deferred<ApiResult<Me>>();
    mockedService.getMe.mockReturnValue(pending.promise);
    renderRoute();
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    expect(screen.queryByText("privada")).not.toBeInTheDocument();
    await act(async () => {
      pending.resolve(apiOk(createMockMe()));
      await pending.promise;
    });
    expect(screen.getByText("privada")).toBeInTheDocument();
  });

  it("should show loadError and Reintentar without connection, and retry (CL27)", async () => {
    mockedService.getMe.mockResolvedValueOnce(apiNetworkError());
    mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe()));
    renderRoute();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo cargar. Revisá tu conexión e intentá de nuevo."
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("privada")).toBeInTheDocument();
    expect(mockedService.getMe).toHaveBeenCalledTimes(2);
  });

  it("should go to /iniciar-sesion without notice on noSession", async () => {
    mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
    renderRoute();
    expect(await screen.findByText("pública null")).toBeInTheDocument();
  });

  it("should go to /iniciar-sesion with the sessionClosed notice (CL8)", async () => {
    mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
    renderRoute();
    expect(await screen.findByText('pública {"notice":"sessionClosed"}')).toBeInTheDocument();
  });

  describe("list from the start", () => {
    it("should keep it at / so the first entry does not ask again (RN4)", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      renderRoute("/");
      await screen.findByText("privada");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "entrar" }));
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
    });

    it("should discard it with a session on a route that is not /", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      renderRoute("/otra");
      const user = userEvent.setup();
      await user.click(await screen.findByRole("button", { name: "ir a la raíz" }));
      await screen.findByText("privada");
      await user.click(screen.getByRole("button", { name: "entrar" }));
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
    });
  });
});
