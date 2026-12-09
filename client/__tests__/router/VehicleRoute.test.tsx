import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { Route, Routes, useLocation, useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { NavigateFunction } from "react-router";
import type { ApiResult } from "@/types/api";
import type { VehicleRecordsPage } from "@/types/app";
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
  createMockRecordsPage,
  createMockVehicleSummaryList,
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
      <Route path="/login" element={<ShowState />} />
      <Route element={<AccountRoute />}>
        <Route path="/vehicles" element={<Home />} />
        <Route path="/vehicles/:vehicleId" element={<VehicleRoute />}>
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
          <Route path="/vehicles/:vehicleId" element={<VehicleRoute />}>
            <Route path="hija" element={<OtherChild />} />
          </Route>
        </Route>
      </Routes>
      <Navigation />
    </>,
    [path]
  );

const FIRST_VIEW = { page: 1, query: "", year: null };

const findVehicle = (plate = "AB 123 CD"): Promise<HTMLElement> =>
  screen.findByRole("heading", { level: 1, name: plate });

const expectNotFound = async (): Promise<void> => {
  expect(
    await screen.findByRole("heading", { level: 1, name: "No encontramos lo que buscás." })
  ).toBeInTheDocument();
  expect(screen.getByText("Puede que se haya eliminado.")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Ir a Mis vehículos" })).toHaveAttribute(
    "href",
    "/vehicles"
  );
  expect(screen.queryByText(/AB 123 CD/)).not.toBeInTheDocument();
};

beforeEach(() => {
  context = null;
  navigateTo = null;
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
});

describe("VehicleRoute", () => {
  it("should ask for page 1 without search nor year and show the skeleton with the known plate while it waits (CL23)", async () => {
    mockedService.searchRecords.mockReturnValue(deferred<ApiResult<VehicleRecordsPage>>().promise);
    const { container } = renderRoute("/vehicles/42");
    await waitFor(() => {
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, FIRST_VIEW);
    });
    expect(mockedService.getVehicle).not.toHaveBeenCalled();
    expect(screen.getByRole("link", { name: "Mis vehículos" })).toBeInTheDocument();
    expect(screen.getByText("AB 123 CD")).toHaveClass("plate", "plate--lg");
    expect(container.querySelectorAll(".skeleton-list--service .skeleton-list__card")).toHaveLength(
      3
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should show a gray plate for a vehicle that is not in the list (CL23)", async () => {
    mockedService.searchRecords.mockReturnValue(deferred<ApiResult<VehicleRecordsPage>>().promise);
    const { container } = renderRoute("/vehicles/99");
    await waitFor(() => {
      expect(mockedService.searchRecords).toHaveBeenCalledWith(99, FIRST_VIEW);
    });
    expect(container.querySelector(".vehicle-screen-skeleton__plate")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
    expect(screen.queryByText("AB 123 CD")).not.toBeInTheDocument();
  });

  it.each([
    [12, "AA 012 AA"],
    [13, null],
  ])(
    "should take the plate of the skeleton from the page of Mis vehículos that is known, for vehicle %s (CL23 de v4)",
    async (vehicleId, plate) => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(createMockVehicleSummaryList(13))));
      mockedService.searchRecords.mockReturnValue(
        deferred<ApiResult<VehicleRecordsPage>>().promise
      );
      const { container } = renderRoute(`/vehicles/${vehicleId}`);
      await waitFor(() => {
        expect(mockedService.searchRecords).toHaveBeenCalledWith(vehicleId, FIRST_VIEW);
      });
      if (plate) {
        expect(screen.getByText(plate)).toHaveClass("plate", "plate--lg");
      } else {
        expect(container.querySelector(".vehicle-screen-skeleton__plate")).toHaveAttribute(
          "aria-hidden",
          "true"
        );
        expect(screen.queryByText(/^AA /)).not.toBeInTheDocument();
      }
    }
  );

  it("should show Cargando… while page 1 has not arrived and then the screen with that page", async () => {
    const pending = deferred<ApiResult<VehicleRecordsPage>>();
    mockedService.searchRecords.mockReturnValue(pending.promise);
    const { container } = renderRoute("/vehicles/42");
    await waitFor(() => {
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, FIRST_VIEW);
    });
    expect(container.querySelector(".vehicle-screen-skeleton")).toBeInTheDocument();
    expect(screen.getByText("Cargando…").closest('[role="status"]')).not.toBeNull();
    await act(async () => {
      pending.resolve(apiOk(createMockRecordsPage()));
      await pending.promise;
    });
    expect(await findVehicle()).toBeInTheDocument();
    expect(container.querySelector(".vehicle-screen-skeleton")).not.toBeInTheDocument();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
  });

  it("should show the not found page without any data on 404 (CL8, CL13)", async () => {
    mockedService.searchRecords.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
    renderRoute("/vehicles/42");
    await expectNotFound();
  });

  it.each(["/vehicles/abc", "/vehicles/0"])(
    "should show the not found page for %s without asking for the services",
    async (path) => {
      renderRoute(path);
      await expectNotFound();
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
    }
  );

  it("should show the state No se pudo cargar. with Reintentar without connection, and retry", async () => {
    mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
    mockedService.searchRecords.mockResolvedValueOnce(apiOk(createMockRecordsPage()));
    const { container } = renderRoute("/vehicles/42");
    expect(
      await screen.findByRole("heading", { level: 2, name: "No se pudo cargar." })
    ).toBeInTheDocument();
    expect(screen.getByText("Revisá tu conexión.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toHaveClass("action--secondary");
    expect(await axe(container)).toHaveNoViolations();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await findVehicle()).toBeInTheDocument();
    expect(mockedService.searchRecords).toHaveBeenCalledTimes(2);
    expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, FIRST_VIEW);
  });

  it("should not request anything when the vehicle is already open after addVehicle", async () => {
    mockedService.addVehicle.mockResolvedValue(apiOk({ id: 7, plate: "AC 456 DE" }, 201));
    renderRoute("/vehicles");
    await screen.findByText("inicio");
    await act(async () => {
      await context?.addVehicle("req-1", "AC 456 DE");
    });
    await act(async () => {
      await navigateTo?.("/vehicles/7");
    });
    expect(await findVehicle("AC 456 DE")).toBeInTheDocument();
    expect(mockedService.searchRecords).not.toHaveBeenCalled();
  });

  it("should draw VehiclePage with the windows of the vehicle over it, without asking again", async () => {
    mockedService.searchRecords.mockResolvedValue(apiOk(createMockRecordsPage()));
    renderWithNavigation("/vehicles/42");
    const heading = await findVehicle();
    await act(async () => {
      await navigateTo?.("/vehicles/42/hija");
    });
    expect(await screen.findByText("hija")).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBe(heading);
    await act(async () => {
      await navigateTo?.("/vehicles/42");
    });
    expect(screen.queryByText("hija")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBe(heading);
    expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
  });

  it("should start another vehicle from scratch", async () => {
    mockedService.searchRecords.mockImplementation((id) =>
      Promise.resolve(
        apiOk(
          id === 57
            ? createMockRecordsPage([], { id: 57, plate: "A 123 BCD" })
            : createMockRecordsPage()
        )
      )
    );
    renderWithNavigation("/vehicles/42");
    const first = await findVehicle();
    await act(async () => {
      await navigateTo?.("/vehicles/57");
    });
    const second = await findVehicle("A 123 BCD");
    expect(second).not.toBe(first);
  });

  it("should go to Iniciá sesión with the notice on sessionClosed", async () => {
    mockedService.searchRecords.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
    renderRoute("/vehicles/42");
    expect(await screen.findByText('pública {"notice":"sessionClosed"}')).toBeInTheDocument();
  });
});
