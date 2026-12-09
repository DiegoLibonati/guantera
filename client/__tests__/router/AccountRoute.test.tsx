import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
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
          void navigate("/vehicles");
        }}
      >
        ir a la raíz
      </button>
    </>
  );
};

const renderRoute = (path = "/vehicles"): RenderResult =>
  renderWithProvider(
    <Routes>
      <Route path="/login" element={<ShowState />} />
      <Route element={<AccountRoute />}>
        <Route
          path="/vehicles"
          element={
            <>
              <p>privada</p>
              <ListProbe />
            </>
          }
        />
        <Route path="/otra" element={<ListProbe />} />
        <Route path="/vehicles/new" element={<ListProbe />} />
        <Route path="/profile" element={<ListProbe />} />
        <Route path="/profile/delete-account" element={<ListProbe />} />
        <Route path="/vehicles/42" element={<ListProbe />} />
        <Route path="/vehicles/42/edit" element={<ListProbe />} />
      </Route>
    </Routes>,
    [path]
  );

describe("AccountRoute", () => {
  it("should show the header, the content and the region of the toasts with a session (FR-002)", async () => {
    mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
    renderRoute();
    expect(await screen.findByText("privada")).toBeInTheDocument();
    expect(screen.getByRole("banner")).toContainElement(
      screen.getByRole("link", { name: "Guantera" })
    );
    expect(screen.getByText("ana@mail.com")).toBeInTheDocument();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("should show the header with only Guantera while getMe has not answered", () => {
    const pending = deferred<ApiResult<Me>>();
    mockedService.getMe.mockReturnValue(pending.promise);
    renderRoute();
    expect(screen.getByRole("link", { name: "Guantera" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument();
  });

  it("should show Cargando… and the gray vehicle cards below Mis vehículos at /vehicles while getMe has not answered (FR-015, R12)", async () => {
    const pending = deferred<ApiResult<Me>>();
    mockedService.getMe.mockReturnValue(pending.promise);
    const { container } = renderRoute("/vehicles");
    expect(screen.getByRole("heading", { level: 1, name: "Mis vehículos" })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    expect(container.querySelector(".skeleton-list--vehicle")).not.toBeNull();
    expect(container.querySelectorAll(".skeleton-list__card")).toHaveLength(3);
    expect(screen.queryByText("privada")).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
    await act(async () => {
      pending.resolve(apiOk(createMockMe()));
      await pending.promise;
    });
    expect(screen.getByText("privada")).toBeInTheDocument();
  });

  it("should show the skeleton of Mis vehículos at /vehicles/new while getMe has not answered", () => {
    mockedService.getMe.mockReturnValue(deferred<ApiResult<Me>>().promise);
    const { container } = renderRoute("/vehicles/new");
    expect(screen.getByRole("heading", { level: 1, name: "Mis vehículos" })).toBeInTheDocument();
    expect(container.querySelector(".skeleton-list--vehicle")).not.toBeNull();
  });

  it.each(["/profile", "/profile/delete-account"])(
    "should show the skeleton of Mi perfil at %s while getMe has not answered (CA11)",
    async (path) => {
      mockedService.getMe.mockReturnValue(deferred<ApiResult<Me>>().promise);
      const { container } = renderRoute(path);
      expect(screen.getByRole("link", { name: "Guantera" })).toBeInTheDocument();
      const main = screen.getByRole("main");
      expect(main).toHaveClass("screen", "profile-page");
      expect(screen.getByRole("link", { name: "Mis vehículos" })).toHaveAttribute(
        "href",
        "/vehicles"
      );
      expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
      expect(main.querySelector(".profile-skeleton")).not.toBeNull();
      expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
      expect(container.querySelector(".skeleton-list")).toBeNull();
      expect(await axe(container)).toHaveNoViolations();
    }
  );

  it("should show the skeleton of the vehicle at its address while getMe has not answered (CL23)", async () => {
    mockedService.getMe.mockReturnValue(deferred<ApiResult<Me>>().promise);
    const { container } = renderRoute("/vehicles/42");
    expect(screen.getByRole("link", { name: "Mis vehículos" })).toHaveAttribute(
      "href",
      "/vehicles"
    );
    expect(container.querySelector(".vehicle-screen-skeleton__plate")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
    expect(container.querySelector(".skeleton-list--service")).not.toBeNull();
    expect(container.querySelectorAll(".skeleton-list__card")).toHaveLength(3);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should show the state No se pudo cargar. with Reintentar without connection, and retry (RN9)", async () => {
    mockedService.getMe.mockResolvedValueOnce(apiNetworkError());
    mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe()));
    const { container } = renderRoute();
    expect(
      await screen.findByRole("heading", { level: 2, name: "No se pudo cargar." })
    ).toBeInTheDocument();
    expect(screen.getByText("Revisá tu conexión.")).toBeInTheDocument();
    const retry = screen.getByRole("button", { name: "Reintentar" });
    expect(retry).toHaveClass("action--secondary");
    expect(screen.getByRole("link", { name: "Guantera" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
    const user = userEvent.setup();
    await user.click(retry);
    expect(await screen.findByText("privada")).toBeInTheDocument();
    expect(mockedService.getMe).toHaveBeenCalledTimes(2);
  });

  it("should go to /login without notice on noSession", async () => {
    mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
    renderRoute();
    expect(await screen.findByText("pública null")).toBeInTheDocument();
  });

  it("should go to /login with the sessionClosed notice (CL8)", async () => {
    mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
    renderRoute();
    expect(await screen.findByText('pública {"notice":"sessionClosed"}')).toBeInTheDocument();
  });

  describe("list from the start", () => {
    it("should keep it at /vehicles so the first entry does not ask again (RN4)", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      renderRoute("/vehicles");
      await screen.findByText("privada");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "entrar" }));
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
    });

    it.each(["/vehicles/42", "/vehicles/42/edit", "/profile", "/profile/delete-account"])(
      "should discard it at the address of a vehicle or of Mi perfil (%s)",
      async (path) => {
        mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
        renderRoute(path);
        const user = userEvent.setup();
        await user.click(await screen.findByRole("button", { name: "ir a la raíz" }));
        await screen.findByText("privada");
        await user.click(screen.getByRole("button", { name: "entrar" }));
        expect(mockedService.getMe).toHaveBeenCalledTimes(2);
      }
    );

    it.each(["/vehicles/new"])(
      "should keep it at %s, which shows Mis vehículos below",
      async (path) => {
        mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
        renderRoute(path);
        const user = userEvent.setup();
        await user.click(await screen.findByRole("button", { name: "ir a la raíz" }));
        await screen.findByText("privada");
        await user.click(screen.getByRole("button", { name: "entrar" }));
        expect(mockedService.getMe).toHaveBeenCalledTimes(1);
      }
    );
  });
});
