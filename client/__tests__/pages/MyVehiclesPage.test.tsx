import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps } from "react-router";
import type { ApiResult } from "@/types/api";
import type { Me, VehicleSummary } from "@/types/app";

import VehicleService from "@/services/vehicleService";

import { expectNoAnnouncedIcon } from "@tests/__mocks__/icon.mock";
import { renderApp } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockFullVehicleList,
  createMockMe,
  createMockVehicle,
  createMockVehicleSummary,
  createMockVehicleSummaryList,
  deferred,
} from "@tests/__mocks__/vehicle.mock";
import { serveAccount, serveVehicleList, serveVehicles } from "@tests/__mocks__/vehicleServer.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const limitReached = "Llegaste al máximo de 20 vehículos.";
const deletedElsewhere = "Este vehículo fue eliminado desde otro dispositivo.";

const renderPage = async (
  vehicles: VehicleSummary[] = createMockMe().vehicles,
  initialEntries: NonNullable<MemoryRouterProps["initialEntries"]> = ["/vehicles"]
): Promise<RenderResult> => {
  mockedService.getMe.mockResolvedValueOnce(apiOk(createMockMe(vehicles)));
  serveVehicles([createMockVehicle()]);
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
      ]);
    });

    it("should have Agregar vehículo as the only primary button, with its icon", async () => {
      await renderPage();
      const add = screen.getByRole("button", { name: "Agregar vehículo" });
      expect(add).toHaveClass("action--primary");
      expect(add).toHaveAttribute("id", "add-vehicle");
      expect(add.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
      expect(add.firstElementChild).toHaveClass(
        "icon",
        "icon--control",
        "action__icon",
        "lucide-plus"
      );
      expect(getMain().querySelectorAll(".action--primary")).toHaveLength(1);
    });

    it("should draw only chevron-right in each vehicle card (CA21, RN2)", async () => {
      await renderPage();
      within(screen.getByRole("list"))
        .getAllByRole("link")
        .forEach((card) => {
          const icons = card.querySelectorAll("svg");
          expect(icons).toHaveLength(1);
          expect(icons[0]).toHaveClass("lucide-chevron-right");
        });
    });

    it("should not have Eliminar cuenta nor its footer, and end with the list (CA10, FR-009)", async () => {
      const { container } = await renderPage();
      expect(screen.queryByRole("button", { name: "Eliminar cuenta" })).not.toBeInTheDocument();
      expect(screen.queryByRole("link", { name: "Eliminar cuenta" })).not.toBeInTheDocument();
      expect(container.querySelector(".my-vehicles-page__footer")).toBeNull();
      expect(container.querySelector(".delete-account")).toBeNull();
      const pagedList = getMain().querySelector(".paged-list");
      expect(pagedList).not.toBeNull();
      expect(getMain().lastElementChild).toBe(pagedList);
    });

    it("should end with the paginator, after the list, with 13 vehicles (CA10)", async () => {
      await renderPage(createMockVehicleSummaryList(13));
      const paginator = getMain().querySelector(".paginator");
      expect(paginator).not.toBeNull();
      expectInOrder([screen.getByRole("list"), paginator as HTMLElement]);
      expect(screen.queryByRole("button", { name: "Eliminar cuenta" })).not.toBeInTheDocument();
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
      expect(within(items[0]!).getByRole("link")).toHaveAttribute("href", "/vehicles/42");
      expect(within(items[1]!).getByRole("link")).toHaveAttribute("href", "/vehicles/57");
      expect(within(items[2]!).getByRole("link")).toHaveAttribute("href", "/vehicles/61");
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

    it("should not focus the heading when it opens with a window on top", async () => {
      await renderPage(createMockMe().vehicles, ["/vehicles/new"]);
      await screen.findByRole("dialog", { name: "Agregar vehículo" });
      expect(screen.getByRole("heading", { level: 1, name: "Mis vehículos" })).not.toHaveFocus();
      expect(screen.getByLabelText("Patente")).toHaveFocus();
    });

    it("should name Agregar vehículo exactly and announce no icon (FR-007)", async () => {
      const { container } = await renderPage();
      expect(document.getElementById("add-vehicle")).toHaveAccessibleName("Agregar vehículo");
      expectNoAnnouncedIcon(container);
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
      expect(buttons[0]?.firstElementChild).toHaveClass("icon", "action__icon", "lucide-plus");
      expect(getMain().querySelector(".state-card svg.lucide-car")).toHaveClass("icon--state");
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Eliminar cuenta" })).not.toBeInTheDocument();
    });

    it("should name the Agregar vehículo of the empty state exactly and announce no icon (FR-007)", async () => {
      const { container } = await renderPage([]);
      expect(document.getElementById("empty-add-vehicle")).toHaveAccessibleName("Agregar vehículo");
      expectNoAnnouncedIcon(container);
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
      expect(getMain().querySelector(".state-card svg.lucide-wifi-off")).toHaveClass("icon--state");
      expect(screen.getByRole("button", { name: "Reintentar" }).querySelector("svg")).toBeNull();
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
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(12);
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

  describe("pages of vehicles (US3)", () => {
    const getContent = (): HTMLElement => {
      const content = document.querySelector<HTMLElement>(".paged-list__content");
      if (!content) throw new Error("sin lista");
      return content;
    };

    const waitForList = async (): Promise<void> => {
      await waitFor(() => {
        expect(document.querySelector(".paged-list__content[aria-busy]")).toBeNull();
        expect(screen.queryByText("Cargando…")).not.toBeInTheDocument();
      });
    };

    const renderPaged = async (count: number): Promise<RenderResult> => {
      serveVehicleList(createMockVehicleSummaryList(count));
      serveVehicles([createMockVehicle()]);
      const result = renderApp(["/vehicles"]);
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
      await waitForList();
      return result;
    };

    const plates = (): string[] =>
      within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((item) => item.querySelector(".plate")?.textContent ?? "");

    const next = (): HTMLElement => screen.getByRole("button", { name: "Página siguiente" });

    const previous = (): HTMLElement => screen.getByRole("button", { name: "Página anterior" });

    const goNext = async (): Promise<void> => {
      const user = userEvent.setup();
      await user.click(next());
      await waitForList();
    };

    const pendingMe = (): ReturnType<typeof deferred<ApiResult<Me>>> => {
      const pending = deferred<ApiResult<Me>>();
      mockedService.getMe.mockReturnValueOnce(pending.promise);
      return pending;
    };

    it("should show the 12 of page 1 with Página 1 de 2 and Siguiente, without Anterior (CA1)", async () => {
      await renderPaged(20);
      expect(plates()).toHaveLength(12);
      expect(plates()[0]).toBe("AA 001 AA");
      expect(plates()[11]).toBe("AA 012 AA");
      expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
      expect(next()).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Página anterior" })).not.toBeInTheDocument();
    });

    it("should ask for page 2 with Siguiente and show its 8 with Página 2 de 2 (CA2)", async () => {
      await renderPaged(20);
      await goNext();
      expect(mockedService.getMe).toHaveBeenLastCalledWith(2);
      expect(plates()).toHaveLength(8);
      expect(plates()[0]).toBe("AA 013 AA");
      expect(plates()[7]).toBe("AA 020 AA");
      expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
      expect(previous()).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Página siguiente" })).not.toBeInTheDocument();
      const user = userEvent.setup();
      await user.click(previous());
      await waitForList();
      expect(mockedService.getMe).toHaveBeenLastCalledWith(1);
      expect(plates()[0]).toBe("AA 001 AA");
    });

    it.each([1, 12])("should not show the paginator with %s vehicles (CA3)", async (count) => {
      await renderPaged(count);
      expect(plates()).toHaveLength(count);
      expect(screen.queryByText(/^Página/)).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Página siguiente" })).not.toBeInTheDocument();
    });

    it("should show Página 1 de 2 with 13 vehicles", async () => {
      await renderPaged(13);
      expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
    });

    it("should not show the paginator nor Agregar vehículo while the list arrives the first time", async () => {
      const twenty = [createMockVehicleSummary(), ...createMockVehicleSummaryList(19)];
      const { container } = await renderPage(twenty);
      expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
      const pending = deferred<ApiResult<Me>>();
      await reenter(pending.promise);
      expect(
        container.querySelectorAll(".skeleton-list--vehicle .skeleton-list__card")
      ).toHaveLength(3);
      expect(screen.queryByText(/^Página/)).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Agregar vehículo" })).not.toBeInTheDocument();
      await act(async () => {
        pending.resolve(apiOk(createMockMe(twenty)));
        await pending.promise;
      });
      expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
    });

    it("should keep the title, Agregar vehículo and the paginator while the page arrives, with gray cards only in the list (RN7)", async () => {
      const { container } = await renderPaged(20);
      const pending = pendingMe();
      const user = userEvent.setup();
      await user.click(next());
      expect(screen.getByRole("heading", { level: 1, name: "Mis vehículos" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Agregar vehículo" })).toBeInTheDocument();
      expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
      expect(within(getContent()).getByRole("status")).toHaveTextContent("Cargando…");
      expect(
        getContent().querySelectorAll(".skeleton-list--vehicle .skeleton-list__card")
      ).toHaveLength(3);
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(getContent()).toHaveAttribute("aria-busy", "true");
      expect(next()).toHaveAttribute("aria-disabled", "true");
      await user.click(next());
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
      expect(await axe(container)).toHaveNoViolations();
      await act(async () => {
        pending.resolve(apiOk(createMockMe(createMockVehicleSummaryList(20), 2)));
        await pending.promise;
      });
      expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
      expect(plates()).toHaveLength(8);
    });

    it("should move the focus to the list when Siguiente is pressed (CA19)", async () => {
      await renderPaged(20);
      const user = userEvent.setup();
      await user.click(next());
      expect(getContent()).toHaveFocus();
      await waitForList();
      expect(getContent()).toHaveFocus();
    });

    it.each([1, 2])(
      "should show vehicleLimitReached with vehicleCount 20 on page %s (escenario 8)",
      async (page) => {
        await renderPaged(20);
        if (page === 2) await goNext();
        const user = userEvent.setup();
        await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
        expect(screen.getByRole("alert")).toHaveTextContent(limitReached);
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      }
    );

    it("should open Agregar vehículo with 13 vehicles on page 2", async () => {
      await renderPaged(13);
      await goNext();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      expect(await screen.findByRole("dialog", { name: "Agregar vehículo" })).toBeInTheDocument();
    });

    it("should show No se pudo cargar. in the list when page 2 does not arrive, and retry page 2 with the focus in the list (RN7)", async () => {
      const { container } = await renderPaged(20);
      mockedService.getMe.mockResolvedValueOnce(apiNetworkError());
      const user = userEvent.setup();
      await user.click(next());
      const retry = await screen.findByRole("button", { name: "Reintentar" });
      expect(getContent()).toContainElement(retry);
      expect(retry).toHaveAttribute("id", "my-vehicles-retry");
      expect(
        within(getContent()).getByRole("heading", { level: 2, name: "No se pudo cargar." })
      ).toBeInTheDocument();
      expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
      expect(next()).not.toHaveAttribute("aria-disabled");
      expect(screen.getByRole("button", { name: "Agregar vehículo" })).toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
      await user.click(retry);
      expect(getContent()).toHaveFocus();
      await waitForList();
      expect(mockedService.getMe).toHaveBeenLastCalledWith(2);
      expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
      expect(plates()).toHaveLength(8);
    });

    it("should answer again to Siguiente after a page that did not arrive", async () => {
      await renderPaged(20);
      mockedService.getMe.mockResolvedValueOnce(apiNetworkError());
      const user = userEvent.setup();
      await user.click(next());
      await screen.findByRole("button", { name: "Reintentar" });
      await user.click(next());
      await waitForList();
      expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
    });

    it("should take the fixed message away with Siguiente (CL14)", async () => {
      await renderPaged(20);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      expect(screen.getByRole("alert")).toHaveTextContent(limitReached);
      await user.click(next());
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      await waitForList();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("should show the 11 without paginator when page 2 arrives as page 1 of 1 (escenario 4, RN6)", async () => {
      const list = serveVehicleList(createMockVehicleSummaryList(13));
      serveVehicles([createMockVehicle()]);
      renderApp(["/vehicles"]);
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
      await waitForList();
      expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
      list.splice(0, 2);
      await goNext();
      expect(mockedService.getMe).toHaveBeenLastCalledWith(2);
      expect(plates()).toHaveLength(11);
      expect(screen.queryByText(/^Página/)).not.toBeInTheDocument();
    });

    it.each([
      ["page 1", false],
      ["page 2", true],
    ])("should have no accessibility violations on %s", async (_page, second) => {
      const { container } = await renderPaged(20);
      if (second) await goNext();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("current mileage (US3 of v9)", () => {
    it("should show the current mileage of each card that has it, and nothing in the others", async () => {
      await renderPage([
        createMockVehicleSummary({ id: 42, currentMileage: { km: 52300, date: "2026-12-08" } }),
        createMockVehicleSummary({ id: 57, plate: "A 123 BCD", currentMileage: null }),
      ]);
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(items[0]).toHaveTextContent("Kilometraje actual: 52.300 km");
      expect(items[0]?.querySelector(".vehicle-card__mileage")).not.toBeNull();
      expect(items[1]).not.toHaveTextContent("Kilometraje actual");
      expect(items[1]?.querySelector(".vehicle-card__mileage")).toBeNull();
    });

    it("should show the value changed on another device when entering again (CA16)", async () => {
      const list = serveAccount([
        createMockVehicleSummary({ currentMileage: { km: 52300, date: "2026-12-08" } }),
      ]);
      renderApp(["/vehicles"]);
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
      expect(await screen.findByText("52.300 km", { exact: false })).toBeInTheDocument();
      const user = userEvent.setup();
      await user.click(screen.getByRole("link", { name: /^AB 123 CD/ }));
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      list[0] = { ...list[0]!, currentMileage: { km: 60000, date: "2026-12-09" } };
      await user.click(screen.getByRole("link", { name: "Mis vehículos" }));
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
      await waitFor(() => {
        expect(screen.getByRole("link", { name: /^AB 123 CD/ })).toHaveTextContent(
          "Kilometraje actual: 60.000 km"
        );
      });
      expect(screen.queryByText("52.300 km", { exact: false })).not.toBeInTheDocument();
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
      serveVehicles([createMockVehicle()]);
      renderApp(["/vehicles", "/vehicles/42"]);
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      mockedService.deleteVehicle.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(createMockMe().vehicles.slice(1))));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Más acciones para AB 123 CD" }));
      await user.click(await screen.findByRole("menuitem", { name: "Eliminar vehículo" }));
      await user.click(
        within(await screen.findByRole("dialog")).getByRole("button", { name: "Eliminar vehículo" })
      );
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
      expect(await screen.findByRole("alert")).toHaveTextContent(deletedElsewhere);
      expectInOrder([screen.getByRole("alert"), await screen.findByRole("list")]);
    });
  });
});
