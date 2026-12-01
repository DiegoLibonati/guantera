import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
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

const Navigation = (): null => {
  navigateTo = useNavigate();
  return null;
};

const ShowState = (): JSX.Element => {
  const location = useLocation();
  return <p>pública {JSON.stringify(location.state)}</p>;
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
          <Route path="hija" element={<OtherChild />} />
        </Route>
      </Route>
    </Routes>,
    [path]
  );

const renderWithNavigation = (path: string): RenderResult =>
  renderWithProvider(
    <>
      <Routes>
        <Route element={<AccountRoute />}>
          <Route path="/vehiculos/:vehicleId" element={<VehicleRoute />}>
            <Route path="hija" element={<OtherChild />} />
          </Route>
        </Route>
      </Routes>
      <Navigation />
    </>,
    [path]
  );

const findVehicle = (plate = "AB 123 CD"): Promise<HTMLElement> =>
  screen.findByRole("heading", { level: 1, name: plate });

const expectNotFound = async (): Promise<void> => {
  expect(
    await screen.findByRole("heading", { level: 1, name: "No encontramos lo que buscás." })
  ).toBeInTheDocument();
  expect(screen.getByText("Puede que se haya eliminado.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Ir a Mis vehículos" })).toHaveAttribute("href", "/");
  expect(screen.queryByText(/AB 123 CD/)).not.toBeInTheDocument();
};

beforeEach(() => {
  context = null;
  navigateTo = null;
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
});

describe("VehicleRoute", () => {
  it("should show the skeleton with the plate known from Mis vehículos while getVehicle has not answered (CL23)", async () => {
    mockedService.getVehicle.mockReturnValue(deferred<ApiResult<Vehicle>>().promise);
    const { container } = renderRoute("/vehiculos/42");
    await waitFor(() => {
      expect(mockedService.getVehicle).toHaveBeenCalledWith(42);
    });
    expect(screen.getByRole("link", { name: "Mis vehículos" })).toBeInTheDocument();
    expect(screen.getByText("AB 123 CD")).toHaveClass("plate", "plate--lg");
    expect(container.querySelectorAll(".skeleton-list--service .skeleton-list__card")).toHaveLength(
      3
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should show a gray plate for a vehicle that is not in the list (CL23)", async () => {
    mockedService.getVehicle.mockReturnValue(deferred<ApiResult<Vehicle>>().promise);
    const { container } = renderRoute("/vehiculos/99");
    await waitFor(() => {
      expect(mockedService.getVehicle).toHaveBeenCalledWith(99);
    });
    expect(container.querySelector(".vehicle-screen-skeleton__plate")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
    expect(screen.queryByText("AB 123 CD")).not.toBeInTheDocument();
  });

  it("should show Cargando… while getVehicle has not answered and then the child", async () => {
    const pending = deferred<ApiResult<Vehicle>>();
    mockedService.getVehicle.mockReturnValue(pending.promise);
    renderRoute("/vehiculos/42");
    await waitFor(() => {
      expect(mockedService.getVehicle).toHaveBeenCalledWith(42);
    });
    expect(screen.getByText("Cargando…").closest('[role="status"]')).not.toBeNull();
    await act(async () => {
      pending.resolve(apiOk(createMockVehicle()));
      await pending.promise;
    });
    expect(await findVehicle()).toBeInTheDocument();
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

  it("should show the state No se pudo cargar. with Reintentar without connection, and retry", async () => {
    mockedService.getVehicle.mockResolvedValueOnce(apiNetworkError());
    mockedService.getVehicle.mockResolvedValueOnce(apiOk(createMockVehicle()));
    const { container } = renderRoute("/vehiculos/42");
    expect(
      await screen.findByRole("heading", { level: 2, name: "No se pudo cargar." })
    ).toBeInTheDocument();
    expect(screen.getByText("Revisá tu conexión.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toHaveClass("action--secondary");
    expect(await axe(container)).toHaveNoViolations();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await findVehicle()).toBeInTheDocument();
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
    expect(await findVehicle("AC 456 DE")).toBeInTheDocument();
    expect(mockedService.getVehicle).not.toHaveBeenCalled();
  });

  it("should draw VehiclePage with the windows of the vehicle over it, without asking again", async () => {
    mockedService.getVehicle.mockResolvedValue(apiOk(createMockVehicle()));
    renderWithNavigation("/vehiculos/42");
    const heading = await findVehicle();
    await act(async () => {
      await navigateTo?.("/vehiculos/42/hija");
    });
    expect(await screen.findByText("hija")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBe(heading);
    await act(async () => {
      await navigateTo?.("/vehiculos/42");
    });
    expect(screen.queryByText("hija")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBe(heading);
    expect(mockedService.getVehicle).toHaveBeenCalledTimes(1);
  });

  it("should start another vehicle from scratch", async () => {
    mockedService.getVehicle.mockImplementation((id) =>
      Promise.resolve(
        apiOk(id === 57 ? { id: 57, plate: "A 123 BCD", records: [] } : createMockVehicle())
      )
    );
    renderWithNavigation("/vehiculos/42");
    const first = await findVehicle();
    await act(async () => {
      await navigateTo?.("/vehiculos/57");
    });
    const second = await findVehicle("A 123 BCD");
    expect(second).not.toBe(first);
  });

  it("should go to Iniciá sesión with the notice on sessionClosed", async () => {
    mockedService.getVehicle.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
    renderRoute("/vehiculos/42");
    expect(await screen.findByText('pública {"notice":"sessionClosed"}')).toBeInTheDocument();
  });
});
