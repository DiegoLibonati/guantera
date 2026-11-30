import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes, useLocation, useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { NavigateFunction } from "react-router";
import type { ApiResult } from "@/types/api";
import type { Vehicle } from "@/types/app";
import type { GuanteraContext } from "@/types/contexts";

import { AccountRoute } from "@/router/AccountRoute";
import { VehicleRoute } from "@/router/VehicleRoute";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import VehicleService from "@/services/vehicleService";

import { renderWithProvider } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockMe,
  createMockVehicle,
  deferred,
} from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

let context: GuanteraContext | null = null;
let navigateTo: NavigateFunction | null = null;

const Home = (): JSX.Element => {
  context = useGuanteraContext();
  navigateTo = useNavigate();
  return <p>inicio</p>;
};

const ShowState = (): JSX.Element => {
  const location = useLocation();
  return <p>pública {JSON.stringify(location.state)}</p>;
};

const VehicleChild = (): JSX.Element => {
  const { vehicle } = useGuanteraContext();
  navigateTo = useNavigate();
  return <p>vehículo {vehicle?.plate}</p>;
};

const OtherChild = (): JSX.Element => {
  navigateTo = useNavigate();
  return <p>hija</p>;
};

const renderRoute = (path: string): RenderResult =>
  renderWithProvider(
    <Routes>
      <Route path="/iniciar-sesion" element={<ShowState />} />
      <Route element={<AccountRoute />}>
        <Route path="/" element={<Home />} />
        <Route path="/vehiculos/:vehicleId" element={<VehicleRoute />}>
          <Route index element={<VehicleChild />} />
          <Route path="hija" element={<OtherChild />} />
        </Route>
      </Route>
    </Routes>,
    [path]
  );

const expectNotFound = async (): Promise<void> => {
  expect(
    await screen.findByRole("heading", { level: 1, name: "No encontramos lo que buscás." })
  ).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Volver a Mis vehículos" })).toBeInTheDocument();
  expect(screen.queryByText(/AB 123 CD/)).not.toBeInTheDocument();
  expect(screen.queryByText(/vehículo /)).not.toBeInTheDocument();
};

beforeEach(() => {
  context = null;
  navigateTo = null;
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
});

describe("VehicleRoute", () => {
  it("should show Cargando… while getVehicle has not answered and then the child", async () => {
    const pending = deferred<ApiResult<Vehicle>>();
    mockedService.getVehicle.mockReturnValue(pending.promise);
    renderRoute("/vehiculos/42");
    await waitFor(() => {
      expect(mockedService.getVehicle).toHaveBeenCalledWith(42);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    await act(async () => {
      pending.resolve(apiOk(createMockVehicle()));
      await pending.promise;
    });
    expect(screen.getByText("vehículo AB 123 CD")).toBeInTheDocument();
  });

  it("should show the not found page without any data on 404 (CL8, CL13)", async () => {
    mockedService.getVehicle.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
    renderRoute("/vehiculos/42");
    await expectNotFound();
  });

  it.each(["/vehiculos/abc", "/vehiculos/0"])(
    "should show the not found page for %s without calling getVehicle",
    async (path) => {
      renderRoute(path);
      await expectNotFound();
      expect(mockedService.getVehicle).not.toHaveBeenCalled();
    }
  );

  it("should show loadError and Reintentar without connection, and retry", async () => {
    mockedService.getVehicle.mockResolvedValueOnce(apiNetworkError());
    mockedService.getVehicle.mockResolvedValueOnce(apiOk(createMockVehicle()));
    renderRoute("/vehiculos/42");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo cargar. Revisá tu conexión e intentá de nuevo."
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("vehículo AB 123 CD")).toBeInTheDocument();
    expect(mockedService.getVehicle).toHaveBeenCalledTimes(2);
  });

  it("should not request anything when the vehicle is already open after addVehicle", async () => {
    mockedService.addVehicle.mockResolvedValue(apiOk({ id: 7, plate: "AC 456 DE" }, 201));
    renderRoute("/");
    await screen.findByText("inicio");
    await act(async () => {
      await context?.addVehicle("req-1", "AC 456 DE");
    });
    await act(async () => {
      await navigateTo?.("/vehiculos/7");
    });
    expect(await screen.findByText("vehículo AC 456 DE")).toBeInTheDocument();
    expect(mockedService.getVehicle).not.toHaveBeenCalled();
  });

  it("should not request again when going to a child route and back", async () => {
    mockedService.getVehicle.mockResolvedValue(apiOk(createMockVehicle()));
    renderRoute("/vehiculos/42");
    await screen.findByText("vehículo AB 123 CD");
    await act(async () => {
      await navigateTo?.("/vehiculos/42/hija");
    });
    expect(await screen.findByText("hija")).toBeInTheDocument();
    await act(async () => {
      await navigateTo?.("/vehiculos/42");
    });
    expect(await screen.findByText("vehículo AB 123 CD")).toBeInTheDocument();
    expect(mockedService.getVehicle).toHaveBeenCalledTimes(1);
  });

  it("should go to Iniciá sesión with the notice on sessionClosed", async () => {
    mockedService.getVehicle.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
    renderRoute("/vehiculos/42");
    expect(await screen.findByText('pública {"notice":"sessionClosed"}')).toBeInTheDocument();
  });
});
