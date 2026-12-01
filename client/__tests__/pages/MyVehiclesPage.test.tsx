import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps } from "react-router";
import type { ApiResult } from "@/types/api";
import type { Me, VehicleSummary } from "@/types/app";

import VehicleService from "@/services/vehicleService";

import { renderApp } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockFullVehicleList,
  createMockMe,
  createMockVehicle,
  createMockVehicleSummary,
  deferred,
} from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const limitReached = "Llegaste al máximo de 20 vehículos.";
const deletedElsewhere = "Este vehículo fue eliminado desde otro dispositivo.";

const renderPage = async (
  vehicles: VehicleSummary[] = createMockMe().vehicles,
  initialEntries: NonNullable<MemoryRouterProps["initialEntries"]> = ["/"]
): Promise<RenderResult> => {
  mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(vehicles)));
  mockedService.getVehicle.mockResolvedValue(apiOk(createMockVehicle()));
  const result = renderApp(initialEntries);
  await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
  await waitFor(() => {
    expect(screen.queryByText("Cargando…")).not.toBeInTheDocument();
  });
  return result;
};

const getMain = (): HTMLElement => screen.getByRole("main");

const reenter = async (next: Promise<ApiResult<Me>>): Promise<void> => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("link", { name: /^AB 123 CD/ }));
  await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
  mockedService.getMe.mockReturnValueOnce(next);
  await user.click(screen.getByRole("link", { name: "Mis vehículos" }));
  await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
};

const expectInOrder = (elements: HTMLElement[]): void => {
  elements.slice(1).forEach((element, index) => {
    const previous = elements[index]!;
    expect(previous.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });
};

describe("MyVehiclesPage", () => {
  describe("with vehicles", () => {
    it("should focus the heading and follow the order of FR-003", async () => {
      await renderPage();
      const heading = screen.getByRole("heading", { level: 1, name: "Mis vehículos" });
      expect(heading).toHaveFocus();
      expectInOrder([
        heading,
        screen.getByRole("button", { name: "Agregar vehículo" }),
        screen.getByRole("list"),
        screen.getByRole("button", { name: "Eliminar cuenta" }),
      ]);
    });

    it("should have Agregar vehículo as the only primary button, with its icon", async () => {
      await renderPage();
      const add = screen.getByRole("button", { name: "Agregar vehículo" });
      expect(add).toHaveClass("action--primary");
      expect(add).toHaveAttribute("id", "add-vehicle");
      expect(add.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      expect(getMain().querySelectorAll(".action--primary")).toHaveLength(1);
    });

    it("should have Eliminar cuenta as danger text at the end", async () => {
      await renderPage();
      const button = screen.getByRole("button", { name: "Eliminar cuenta" });
      expect(button).toHaveClass("action--dangerText");
      expect(button).toHaveAttribute("id", "delete-account");
    });

    it("should not have Cerrar sesión nor Entraste como in the screen", async () => {
      await renderPage();
      expect(
        within(getMain()).queryByRole("button", { name: "Cerrar sesión" })
      ).not.toBeInTheDocument();
      expect(screen.queryByText(/Entraste como/)).not.toBeInTheDocument();
    });

    it("should list one card per vehicle in the order of the API (CA4, RN3 de v3)", async () => {
      await renderPage();
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(items).toHaveLength(3);
      expect(items[0]).toHaveTextContent("AB 123 CD");
      expect(items[1]).toHaveTextContent("A 123 BCD");
      expect(items[2]).toHaveTextContent("123 ABC");
      for (const item of items) {
        expect(within(item).getAllByRole("link")).toHaveLength(1);
        expect(within(item).queryByRole("button")).not.toBeInTheDocument();
      }
      expect(within(items[0]!).getByRole("link")).toHaveAttribute("href", "/vehiculos/42");
      expect(within(items[1]!).getByRole("link")).toHaveAttribute("href", "/vehiculos/57");
      expect(within(items[2]!).getByRole("link")).toHaveAttribute("href", "/vehiculos/61");
      expect(items[0]).toHaveTextContent("3 services");
      expect(items[1]).toHaveTextContent("Sin services");
      expect(items[2]).toHaveTextContent("1 service");
    });

    it("should group the thousands of the count (CL11)", async () => {
      await renderPage([createMockVehicleSummary({ recordCount: 1000 })]);
      expect(screen.getByText("1.000 services")).toBeInTheDocument();
    });

    it("should use the list from the start without another request (RN4)", async () => {
      await renderPage();
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
    });

    it("should open the window Agregar vehículo when there are less than 20", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      expect(await screen.findByRole("dialog", { name: "Agregar vehículo" })).toBeInTheDocument();
    });

    it("should open the window Eliminar tu cuenta with Eliminar cuenta", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar cuenta" }));
      expect(await screen.findByRole("dialog", { name: "Eliminar tu cuenta" })).toBeInTheDocument();
    });

    it("should not focus the heading when it opens with a window on top", async () => {
      await renderPage(createMockMe().vehicles, ["/vehiculos/nuevo"]);
      await screen.findByRole("dialog", { name: "Agregar vehículo" });
      expect(screen.getByRole("heading", { level: 1, name: "Mis vehículos" })).not.toHaveFocus();
      expect(screen.getByLabelText("Patente")).toHaveFocus();
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("without vehicles", () => {
    it("should show the empty state with its Agregar vehículo and not the one above (CA2, RN9)", async () => {
      await renderPage([]);
      expect(
        screen.getByRole("heading", { level: 2, name: "Todavía no agregaste ningún vehículo." })
      ).toBeInTheDocument();
      expect(screen.getByText("Agregá la patente para empezar tu libreta.")).toBeInTheDocument();
      const buttons = screen.getAllByRole("button", { name: "Agregar vehículo" });
      expect(buttons).toHaveLength(1);
      expect(buttons[0]).toHaveAttribute("id", "empty-add-vehicle");
      expect(buttons[0]).toHaveClass("action--primary");
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Eliminar cuenta" })).toBeInTheDocument();
    });

    it("should open the window Agregar vehículo from the empty state", async () => {
      await renderPage([]);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      expect(await screen.findByRole("dialog", { name: "Agregar vehículo" })).toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage([]);
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("entering again", () => {
    it("should ask for the list again with 3 gray cards instead of the previous one (FR-015)", async () => {
      const { container } = await renderPage();
      const pending = deferred<ApiResult<Me>>();
      await reenter(pending.promise);
      expect(screen.getByText("Cargando…")).toBeInTheDocument();
      expect(
        container.querySelectorAll(".skeleton-list--vehicle .skeleton-list__card")
      ).toHaveLength(3);
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Agregar vehículo" })).not.toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
      await act(async () => {
        pending.resolve(apiOk(createMockMe([createMockVehicleSummary({ recordCount: 4 })])));
        await pending.promise;
      });
      expect(screen.getByText("4 services")).toBeInTheDocument();
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
    });

    it("should show the state No se pudo cargar. with Reintentar without connection, and retry (CL17 de v3, RN9)", async () => {
      const { container } = await renderPage();
      await reenter(Promise.resolve(apiNetworkError()));
      expect(
        await screen.findByRole("heading", { level: 2, name: "No se pudo cargar." })
      ).toBeInTheDocument();
      expect(screen.getByText("Revisá tu conexión.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Reintentar" })).toHaveClass("action--secondary");
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Agregar vehículo" })).not.toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
      mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe()));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Reintentar" }));
      expect(await screen.findByRole("list")).toBeInTheDocument();
      expect(screen.queryByText("No se pudo cargar.")).not.toBeInTheDocument();
      expect(mockedService.getMe).toHaveBeenCalledTimes(3);
    });
  });

  describe("with 20 vehicles", () => {
    it("should show vehicleLimitReached and stay on the page when tapping Agregar vehículo (CA11, RN1 de v3)", async () => {
      await renderPage(createMockFullVehicleList());
      const user = userEvent.setup();
      const button = screen.getByRole("button", { name: "Agregar vehículo" });
      await user.click(button);
      expect(screen.getByRole("alert")).toHaveTextContent(limitReached);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(button).toHaveFocus();
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(20);
    });

    it("should put the message between the title and the list", async () => {
      await renderPage(createMockFullVehicleList());
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      expectInOrder([
        screen.getByRole("button", { name: "Agregar vehículo" }),
        screen.getByRole("alert"),
        screen.getByRole("list"),
      ]);
    });

    it("should have no accessibility violations with the message", async () => {
      const { container } = await renderPage(createMockFullVehicleList());
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("last service (US5, CA21, CA22)", () => {
    it("should show the lastRecord of each card, and none without services", async () => {
      await renderPage([
        createMockVehicleSummary({ id: 42, lastRecord: { date: "2026-03-15", km: 45200 } }),
        createMockVehicleSummary({
          id: 57,
          plate: "A 123 BCD",
          recordCount: 0,
          lastRecord: null,
        }),
      ]);
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(items[0]).toHaveTextContent("Último: 15/03/2026 · 45.200 km");
      expect(items[1]).toHaveTextContent("Sin services");
      expect(items[1]).not.toHaveTextContent("Último");
    });

    it("should ask for the list again and show the new last service after a vehicle (CA22)", async () => {
      await renderPage([
        createMockVehicleSummary({ lastRecord: { date: "2026-03-15", km: 45200 } }),
      ]);
      await reenter(
        Promise.resolve(
          apiOk(
            createMockMe([
              createMockVehicleSummary({
                recordCount: 4,
                lastRecord: { date: "2026-11-20", km: 50000 },
              }),
            ])
          )
        )
      );
      expect(await screen.findByText("Último: 20/11/2026 · 50.000 km")).toBeInTheDocument();
      expect(screen.queryByText("Último: 15/03/2026 · 45.200 km")).not.toBeInTheDocument();
    });
  });

  describe("a vehicle deleted from another device", () => {
    it("should show vehicleDeletedElsewhere above the list after leaving the vehicle", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      mockedService.getVehicle.mockResolvedValue(apiOk(createMockVehicle()));
      renderApp(["/", "/vehiculos/42"]);
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      mockedService.deleteVehicle.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(createMockMe().vehicles.slice(1))));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar vehículo" })
      );
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
      expect(await screen.findByRole("alert")).toHaveTextContent(deletedElsewhere);
      expectInOrder([screen.getByRole("alert"), await screen.findByRole("list")]);
    });
  });
});
