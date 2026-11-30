import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { Route, Routes, useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps } from "react-router";
import type { ApiResult } from "@/types/api";
import type { Me, RouteState, VehicleSummary } from "@/types/app";

import MyVehiclesPage from "@/pages/MyVehiclesPage/MyVehiclesPage";

import { AccountRoute } from "@/router/AccountRoute";

import VehicleService from "@/services/vehicleService";

import { renderWithProvider } from "@tests/__mocks__/render.mock";
import {
  apiNetworkError,
  apiOk,
  createMockFullVehicleList,
  createMockMe,
  createMockVehicleSummary,
  deferred,
} from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const loadError = "No se pudo cargar. Revisá tu conexión e intentá de nuevo.";
const limitReached = "Llegaste al máximo de 20 vehículos.";
const deletedElsewhere = "Este vehículo fue eliminado desde otro dispositivo.";

let returnState: RouteState | null = null;

const Elsewhere = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        void navigate("/", { state: returnState });
      }}
    >
      volver
    </button>
  );
};

const renderPage = async (
  vehicles: VehicleSummary[] = createMockMe().vehicles,
  initialEntries: NonNullable<MemoryRouterProps["initialEntries"]> = ["/"]
): Promise<RenderResult> => {
  mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(vehicles)));
  const result = renderWithProvider(
    <Routes>
      <Route element={<AccountRoute />}>
        <Route path="/" element={<MyVehiclesPage />} />
        <Route path="/vehiculos/nuevo" element={<p>agregar</p>} />
        <Route path="/eliminar-cuenta" element={<Elsewhere />} />
      </Route>
    </Routes>,
    initialEntries
  );
  await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
  await waitFor(() => {
    expect(screen.queryByText("Cargando…")).not.toBeInTheDocument();
  });
  return result;
};

const reenter = async (
  next: Promise<ApiResult<Me>>,
  state: RouteState | null = null
): Promise<void> => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Eliminar cuenta" }));
  returnState = state;
  mockedService.getMe.mockReturnValueOnce(next);
  await user.click(screen.getByRole("button", { name: "volver" }));
  await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
};

const alertTexts = (): string[] =>
  screen.getAllByRole("alert").map((element) => element.textContent);

const expectInOrder = (elements: HTMLElement[]): void => {
  elements.slice(1).forEach((element, index) => {
    const previous = elements[index]!;
    expect(previous.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });
};

beforeEach(() => {
  returnState = null;
});

describe("MyVehiclesPage", () => {
  describe("with vehicles", () => {
    it("should focus the heading and follow the order of RN3 (FR-009)", async () => {
      await renderPage();
      const heading = screen.getByRole("heading", { level: 1, name: "Mis vehículos" });
      expect(heading).toHaveFocus();
      expectInOrder([
        heading,
        screen.getByText("Entraste como ana@mail.com"),
        screen.getByRole("button", { name: "Cerrar sesión" }),
        screen.getByRole("button", { name: "Eliminar cuenta" }),
        screen.getByRole("button", { name: "Agregar vehículo" }),
        screen.getByRole("list"),
      ]);
    });

    it("should list one link per vehicle in the order of the API (CA4, FR-003)", async () => {
      await renderPage();
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(items.map((item) => item.textContent)).toEqual([
        "AB 123 CD · 3 services",
        "A 123 BCD · Sin services",
        "123 ABC · 1 service",
      ]);
      for (const item of items) {
        expect(within(item).getAllByRole("link")).toHaveLength(1);
        expect(within(item).queryByRole("button")).not.toBeInTheDocument();
      }
      expect(screen.getByRole("link", { name: "AB 123 CD · 3 services" })).toHaveAttribute(
        "href",
        "/vehiculos/42"
      );
      expect(screen.getByRole("link", { name: "A 123 BCD · Sin services" })).toHaveAttribute(
        "href",
        "/vehiculos/57"
      );
      expect(screen.getByRole("link", { name: "123 ABC · 1 service" })).toHaveAttribute(
        "href",
        "/vehiculos/61"
      );
    });

    it("should group the thousands of the count (CL11)", async () => {
      await renderPage([createMockVehicleSummary({ recordCount: 1000 })]);
      expect(screen.getByRole("link", { name: "AB 123 CD · 1.000 services" })).toBeInTheDocument();
    });

    it("should use the list from the start without another request (RN4)", async () => {
      await renderPage();
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
    });

    it("should go to /vehiculos/nuevo with Agregar vehículo when there are less than 20", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      expect(screen.getByText("agregar")).toBeInTheDocument();
    });
  });

  describe("without vehicles", () => {
    it("should show noVehicles and Agregar vehículo without a list (CA2, CL7)", async () => {
      await renderPage([]);
      expect(screen.getByText("Todavía no agregaste ningún vehículo.").tagName).toBe("P");
      expect(screen.getByRole("button", { name: "Agregar vehículo" })).toBeInTheDocument();
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(screen.getByText("Entraste como ana@mail.com")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Eliminar cuenta" })).toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage([]);
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("entering again", () => {
    it("should show Cargando… with the email and without the previous list while it asks", async () => {
      const { container } = await renderPage();
      const pending = deferred<ApiResult<Me>>();
      await reenter(pending.promise);
      expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
      expect(screen.getByText("Entraste como ana@mail.com")).toBeInTheDocument();
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
      await act(async () => {
        pending.resolve(apiOk(createMockMe([createMockVehicleSummary({ recordCount: 4 })])));
        await pending.promise;
      });
      expect(screen.getByRole("link", { name: "AB 123 CD · 4 services" })).toBeInTheDocument();
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
    });

    it("should show loadError and Reintentar without connection, and retry (CL17)", async () => {
      const { container } = await renderPage();
      await reenter(Promise.resolve(apiNetworkError()));
      expect(await screen.findByText(loadError)).toHaveAttribute("role", "alert");
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe()));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Reintentar" }));
      expect(await screen.findByRole("list")).toBeInTheDocument();
      expect(screen.queryByText(loadError)).not.toBeInTheDocument();
      expect(mockedService.getMe).toHaveBeenCalledTimes(3);
    });
  });

  describe("with 20 vehicles", () => {
    it("should show vehicleLimitReached and stay on the page when tapping Agregar vehículo (CA11, CL3)", async () => {
      await renderPage(createMockFullVehicleList());
      const user = userEvent.setup();
      const button = screen.getByRole("button", { name: "Agregar vehículo" });
      await user.click(button);
      expect(screen.getByText(limitReached)).toHaveAttribute("role", "alert");
      expect(screen.queryByText("agregar")).not.toBeInTheDocument();
      expect(button).toHaveFocus();
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(20);
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage(createMockFullVehicleList());
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("arrival notices", () => {
    it.each([
      ["vehicleDeletedElsewhere", deletedElsewhere],
      ["vehicleLimitReached", limitReached],
    ] as const)("should show %s in the alert", async (notice, text) => {
      await renderPage(createMockMe().vehicles, [{ pathname: "/", state: { notice } }]);
      expect(screen.getByText(text)).toHaveAttribute("role", "alert");
    });

    it("should clear the notice when tapping Agregar vehículo", async () => {
      await renderPage(createMockFullVehicleList(), [
        { pathname: "/", state: { notice: "vehicleDeletedElsewhere" } },
      ]);
      expect(screen.getByText(deletedElsewhere)).toBeInTheDocument();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      expect(screen.queryByText(deletedElsewhere)).not.toBeInTheDocument();
      expect(alertTexts()).toContain(limitReached);
    });

    it("should clear the notice when tapping Reintentar", async () => {
      await renderPage();
      await reenter(Promise.resolve(apiNetworkError()), { notice: "vehicleDeletedElsewhere" });
      expect(await screen.findByText(deletedElsewhere)).toBeInTheDocument();
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe()));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Reintentar" }));
      await waitFor(() => {
        expect(screen.queryByText(deletedElsewhere)).not.toBeInTheDocument();
      });
      expect(await screen.findByRole("list")).toBeInTheDocument();
    });
  });
});
