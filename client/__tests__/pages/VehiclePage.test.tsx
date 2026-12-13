import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useLocation, useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps, NavigateFunction } from "react-router";
import type { ApiResult } from "@/types/api";
import type { Vehicle, VehicleRecordsPage } from "@/types/app";

import { GuanteraRouter } from "@/router/GuanteraRouter";

import { DESKTOP_QUERY, WIDE_SCREEN_QUERY } from "@/constants/vars";

import DownloadService from "@/services/downloadService";
import LogbookPdfService from "@/services/logbookPdfService";
import VehicleService from "@/services/vehicleService";

import {
  expectAlertMessage,
  expectNoAnnouncedIcon,
  expectNoIcon,
} from "@tests/__mocks__/icon.mock";
import { setMediaQuery } from "@tests/__mocks__/matchMedia.mock";
import { renderWithProvider } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockEmptyVehicle,
  createMockMe,
  createMockRecords37,
  createMockRecordsPage,
  createMockVehicle,
  deferred,
  pageFrom,
} from "@tests/__mocks__/vehicle.mock";
import { serveVehicles } from "@tests/__mocks__/vehicleServer.mock";

jest.mock("@/services/logbookPdfService");
jest.mock("@/services/downloadService");
jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const saveError = "No se pudo guardar. Revisá tu conexión e intentá de nuevo.";
const downloadError = "No se pudo descargar la libreta. Revisá tu conexión e intentá de nuevo.";
const vehicleDeletedElsewhere = "Este vehículo fue eliminado desde otro dispositivo.";
const serviceDeletedElsewhere = "Este service fue eliminado desde otro dispositivo.";

let probeNavigate: NavigateFunction | null = null;
let probeState: unknown = null;

const LocationProbe = (): JSX.Element => {
  const location = useLocation();
  probeNavigate = useNavigate();
  probeState = location.state;
  return (
    <>
      <p hidden data-testid="location">
        {location.pathname}
      </p>
      <p hidden data-testid="search">
        {location.search}
      </p>
    </>
  );
};

const renderAt = (entries: NonNullable<MemoryRouterProps["initialEntries"]>): RenderResult =>
  renderWithProvider(
    <>
      <GuanteraRouter />
      <LocationProbe />
    </>,
    entries
  );

const renderPage = async (
  vehicle: Vehicle = createMockVehicle(),
  entries: NonNullable<MemoryRouterProps["initialEntries"]> = ["/vehicles", "/vehicles/42"]
): Promise<RenderResult> => {
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
  serveVehicles([vehicle]);
  const result = renderAt(entries);
  await screen.findByRole("heading", { level: 1, name: vehicle.plate });
  return result;
};

const currentPath = (): string | null => screen.getByTestId("location").textContent;

const currentSearch = (): string | null => screen.getByTestId("search").textContent;

const getContent = (): HTMLElement => {
  const content = document.querySelector<HTMLElement>(".paged-list__content");
  if (!content) throw new Error("sin lista");
  return content;
};

const waitForRecords = async (): Promise<void> => {
  await waitFor(() => {
    expect(getContent()).not.toHaveAttribute("aria-busy");
  });
};

const typeSearch = async (query: string): Promise<void> => {
  const user = userEvent.setup();
  const box = screen.getByRole("searchbox", { name: "Buscar en los services" });
  await user.clear(box);
  await user.type(box, query);
  await waitFor(() => {
    expect(mockedService.searchRecords).toHaveBeenLastCalledWith(
      42,
      expect.objectContaining({ query })
    );
  });
  await waitForRecords();
};

const chooseYear = async (year: string): Promise<void> => {
  const user = userEvent.setup();
  await user.selectOptions(screen.getByRole("combobox", { name: "Año" }), year);
  await waitForRecords();
};

const getMain = (): HTMLElement => screen.getByRole("main");

const getItemByKm = (km: string): HTMLElement => {
  const item = within(screen.getByRole("list"))
    .getAllByRole("listitem")
    .find((element) => element.querySelector(".service-record-item__km")?.textContent === km);
  if (!item) throw new Error("sin item");
  return item;
};

const openDeleteRecord = async (km: string): Promise<void> => {
  const user = userEvent.setup();
  await user.click(within(getItemByKm(km)).getByRole("button", { name: /^Eliminar service del / }));
  await waitFor(() => {
    expect(probeState).toEqual({ confirm: true });
  });
};

const confirmDeleteRecord = async (km: string): Promise<void> => {
  await openDeleteRecord(km);
  const user = userEvent.setup();
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" }));
};

const menuButton = (): HTMLElement => {
  const button = document.getElementById("vehicle-menu-button");
  if (!button) throw new Error("sin Más acciones");
  return button;
};

const openVehicleMenu = async (): Promise<ReturnType<typeof userEvent.setup>> => {
  const user = userEvent.setup();
  await user.click(menuButton());
  await waitFor(() => {
    expect(screen.getByRole("menuitem", { name: "Corregir patente" })).toHaveFocus();
  });
  return user;
};

const chooseVehicleAction = async (
  name: "Corregir patente" | "Eliminar vehículo"
): Promise<ReturnType<typeof userEvent.setup>> => {
  const user = await openVehicleMenu();
  await user.click(screen.getByRole("menuitem", { name }));
  return user;
};

const openDeleteVehicle = async (): Promise<void> => {
  await chooseVehicleAction("Eliminar vehículo");
  await screen.findByRole("dialog");
  await waitFor(() => {
    expect(probeState).toEqual({ confirm: true });
  });
};

const openEditPlate = async (): Promise<ReturnType<typeof userEvent.setup>> => {
  const user = await chooseVehicleAction("Corregir patente");
  await screen.findByRole("dialog", { name: "Corregir patente" });
  return user;
};

const controlsAfterTheList = (): Element[] => {
  const list = getMain().querySelector(".paged-list");
  if (!list) throw new Error("sin lista");
  return Array.from(getMain().querySelectorAll("a, button, input, select")).filter(
    (control) =>
      !list.contains(control) &&
      control.closest("dialog") === null &&
      (list.compareDocumentPosition(control) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0
  );
};

const confirmDeleteVehicle = async (): Promise<void> => {
  await openDeleteVehicle();
  const user = userEvent.setup();
  await user.click(
    within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar vehículo" })
  );
};

const goBack = async (): Promise<void> => {
  await act(async () => {
    await probeNavigate?.(-1);
  });
};

const expectInOrder = (elements: HTMLElement[]): void => {
  elements.slice(1).forEach((element, index) => {
    const previous = elements[index]!;
    expect(previous.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });
};

const showServiceDeletedElsewhere = async (): Promise<void> => {
  const remove = mockedService.deleteRecord.getMockImplementation();
  mockedService.updateRecord.mockImplementationOnce(async (vehicleId, id) => {
    await remove!(vehicleId, id);
    return apiHttpError(404, { code: "serviceNotFound" });
  });
  const user = userEvent.setup();
  await user.click(
    within(getItemByKm("45.000 km")).getByRole("button", { name: /^Editar service del / })
  );
  await screen.findByRole("dialog", { name: "Editar service" });
  await user.click(screen.getByRole("button", { name: "Guardar" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(serviceDeletedElsewhere);
};

beforeEach(() => {
  probeNavigate = null;
  probeState = null;
});

describe("VehiclePage", () => {
  describe("layout (FR-001 of v10)", () => {
    it("should follow the order of FR-001 from top to bottom (CA1)", async () => {
      await renderPage();
      expectInOrder([
        screen.getByRole("link", { name: "Mis vehículos" }),
        screen.getByRole("heading", { level: 1, name: "AB 123 CD" }),
        screen.getByText("3 services"),
        screen.getByText(/^Último:/),
        screen.getByText("Kilometraje actual"),
        screen.getByRole("button", { name: "Agregar service" }),
        screen.getByRole("button", { name: "Más acciones para AB 123 CD" }),
        screen.getByRole("button", { name: "Actualizar kilometraje" }),
        screen.getByRole("button", { name: "Descargar libreta" }),
        screen.getByRole("searchbox", { name: "Buscar en los services" }),
        screen.getByRole("list"),
      ]);
    });

    it("should put Más acciones after Descargar libreta on a computer (CA1, CA3)", async () => {
      setMediaQuery(WIDE_SCREEN_QUERY, true);
      setMediaQuery(DESKTOP_QUERY, true);
      await renderPage();
      expectInOrder([
        screen.getByRole("button", { name: "Agregar service" }),
        screen.getByRole("button", { name: "Actualizar kilometraje" }),
        screen.getByRole("button", { name: "Descargar libreta" }),
        screen.getByRole("button", { name: "Más acciones para AB 123 CD" }),
        screen.getByRole("searchbox", { name: "Buscar en los services" }),
      ]);
    });

    it("should not have any action after the list (CA2, FR-002)", async () => {
      await renderPage();
      expect(controlsAfterTheList()).toEqual([]);
      expect(getMain().querySelector(".vehicle-page__footer")).toBeNull();
      expect(screen.queryByRole("button", { name: "Corregir patente" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Eliminar vehículo" })).not.toBeInTheDocument();
    });

    it("should not have any action after the list nor the paginator with several pages (CA2)", async () => {
      await renderPage(createMockVehicle({ records: createMockRecords37() }));
      await waitForRecords();
      expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
      expect(controlsAfterTheList()).toEqual([]);
    });

    it("should have no accessibility violations with the menu open", async () => {
      const { container } = await renderPage();
      await openVehicleMenu();
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should put the bar right after the mileage card (FR-001 of v10)", async () => {
      await renderPage();
      const bar = getMain().querySelector(".vehicle-actions");
      expect(bar?.previousElementSibling).toHaveClass("mileage-card");
      expect(getMain().querySelector(".vehicle-page__actions")).toBeNull();
    });

    it.each([
      ["a phone", (): void => undefined],
      [
        "a tablet",
        (): void => {
          setMediaQuery(WIDE_SCREEN_QUERY, true);
        },
      ],
      [
        "a computer",
        (): void => {
          setMediaQuery(WIDE_SCREEN_QUERY, true);
          setMediaQuery(DESKTOP_QUERY, true);
        },
      ],
    ])("should have no accessibility violations with the bar on %s", async (_width, setWidth) => {
      setWidth();
      const { container } = await renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should have Mis vehículos as a link to /vehicles with arrow-left hidden from screen readers (CA16)", async () => {
      await renderPage();
      const back = screen.getByRole("link", { name: "Mis vehículos" });
      expect(back).toHaveAttribute("href", "/vehicles");
      expect(back).toHaveClass("action", "action--text");
      expect(back).toHaveTextContent(/^Mis vehículos$/);
      expect(back.querySelector("svg.lucide-arrow-left")).toHaveAttribute("aria-hidden", "true");
      const controls = Array.from(
        getMain().querySelectorAll<HTMLElement>("a, button, input, select")
      );
      expect(controls[0]).toBe(back);
    });

    it("should show the plate as a big plate inside the h1", async () => {
      await renderPage();
      const heading = screen.getByRole("heading", { level: 1, name: "AB 123 CD" });
      expect(within(heading).getByText("AB 123 CD")).toHaveClass("plate", "plate--lg");
    });

    it("should have the types of RN5 in its buttons, with a single primary one", async () => {
      await renderPage();
      expect(screen.getByRole("button", { name: "Agregar service" })).toHaveClass(
        "action--primary"
      );
      expect(screen.getByRole("button", { name: "Actualizar kilometraje" })).toHaveClass(
        "action--secondary"
      );
      expect(screen.getByRole("button", { name: "Descargar libreta" })).toHaveClass(
        "action--secondary"
      );
      expect(screen.getByRole("button", { name: "Más acciones para AB 123 CD" })).toHaveClass(
        "action--secondary",
        "icon-button"
      );
      expect(getMain().querySelectorAll(".action--primary")).toHaveLength(1);
    });

    it("should put the icons of the bar hidden from screen readers", async () => {
      await renderPage();
      for (const name of ["Agregar service", "Actualizar kilometraje", "Descargar libreta"]) {
        expect(screen.getByRole("button", { name }).querySelector("svg")).toHaveAttribute(
          "aria-hidden",
          "true"
        );
      }
    });

    it.each([
      ["Agregar service", "lucide-plus"],
      ["Actualizar kilometraje", "lucide-gauge"],
      ["Descargar libreta", "lucide-file-down"],
    ])("should draw the icon of %s before its text (CA14, CA16)", async (name, iconClass) => {
      setMediaQuery(WIDE_SCREEN_QUERY, true);
      await renderPage();
      const button = screen.getByRole("button", { name });
      const icon = button.firstElementChild;
      expect(icon?.tagName.toLowerCase()).toBe("svg");
      expect(icon).toHaveClass("icon", "icon--control", "action__icon", iconClass);
      expect(button).toHaveTextContent(new RegExp(`^${name}$`));
    });

    it.each([
      ["Corregir patente", "lucide-pencil"],
      ["Eliminar vehículo", "lucide-trash-2"],
    ])("should draw the icon of the option %s before its text (RN3)", async (name, iconClass) => {
      await renderPage();
      await openVehicleMenu();
      const item = screen.getByRole("menuitem", { name });
      const icon = item.firstElementChild;
      expect(icon?.tagName.toLowerCase()).toBe("svg");
      expect(icon).toHaveClass("icon", "icon--control", iconClass);
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(item).toHaveTextContent(new RegExp(`^${name}$`));
    });

    it("should keep the exact names of the buttons with an icon and announce no icon (FR-007)", async () => {
      const { container } = await renderPage();
      expect(document.getElementById("add-record")).toHaveAccessibleName("Agregar service");
      expect(document.getElementById("update-mileage")).toHaveAccessibleName(
        "Actualizar kilometraje"
      );
      expect(document.getElementById("download-logbook")).toHaveAccessibleName("Descargar libreta");
      expect(menuButton()).toHaveAccessibleName("Más acciones para AB 123 CD");
      expectNoAnnouncedIcon(container);

      await openVehicleMenu();
      expect(document.getElementById("vehicle-menu-edit-plate")).toHaveAccessibleName(
        "Corregir patente"
      );
      expect(document.getElementById("vehicle-menu-delete")).toHaveAccessibleName(
        "Eliminar vehículo"
      );
      expectNoAnnouncedIcon(container);
      await userEvent.setup().keyboard("{Escape}");

      await typeSearch("correa");
      await waitFor(() => {
        expect(document.getElementById("clear-filters")).toHaveAccessibleName("Limpiar filtros");
      });
      expectNoAnnouncedIcon(container);

      await typeSearch("zzzz");
      await waitFor(() => {
        expect(document.getElementById("no-results-clear-filters")).toHaveAccessibleName(
          "Limpiar filtros"
        );
      });
      expectNoAnnouncedIcon(container);
    });

    it("should name Agregar service of an empty vehicle exactly, announcing no icon (FR-007)", async () => {
      const { container } = await renderPage(createMockEmptyVehicle());
      expect(document.getElementById("empty-add-record")).toHaveAccessibleName("Agregar service");
      expectNoAnnouncedIcon(container);
    });

    it("should not draw arrow-down in Descargar libreta", async () => {
      await renderPage();
      expect(
        screen
          .getByRole("button", { name: "Descargar libreta" })
          .querySelector("svg.lucide-arrow-down")
      ).toBeNull();
    });

    it("should not draw icons in the plate, the count, the last service nor the cards (RN2, CA2, CA3)", async () => {
      await renderPage();
      expectNoIcon(
        screen.getByRole("heading", { level: 1, name: "AB 123 CD" }),
        getMain().querySelector(".vehicle-page__count")!,
        getMain().querySelector(".vehicle-page__last")!,
        ...Array.from(getMain().querySelectorAll(".service-record-item__data"))
      );
    });

    it("should order the list from the most recent (RN6 de v1)", async () => {
      await renderPage();
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(
        items.map((item) => item.querySelector(".service-record-item__km")?.textContent)
      ).toEqual(["45.200 km", "45.000 km", "30.000 km"]);
    });

    it("should focus the plate heading on arrival", async () => {
      await renderPage();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toHaveFocus();
    });

    it("should not focus the heading when it opens with a window on top", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      serveVehicles([createMockVehicle()]);
      renderAt(["/vehicles/42/edit"]);
      await screen.findByRole("dialog", { name: "Corregir patente" });
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).not.toHaveFocus();
    });

    it("should not show the session actions in the screen (FR-002)", async () => {
      await renderPage();
      expect(
        within(getMain()).queryByRole("button", { name: "Cerrar sesión" })
      ).not.toBeInTheDocument();
      expect(
        within(getMain()).queryByRole("button", { name: "Eliminar cuenta" })
      ).not.toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("without services (RN9, CL2)", () => {
    const setWidths: [string, () => void][] = [
      ["a phone", (): void => undefined],
      [
        "a tablet",
        (): void => {
          setMediaQuery(WIDE_SCREEN_QUERY, true);
        },
      ],
      [
        "a computer",
        (): void => {
          setMediaQuery(WIDE_SCREEN_QUERY, true);
          setMediaQuery(DESKTOP_QUERY, true);
        },
      ],
    ];

    const barIds = (): string[] =>
      Array.from(getMain().querySelectorAll(".vehicle-actions button:not([role='menuitem'])")).map(
        (button) => button.id
      );

    it.each(setWidths)(
      "should have only Actualizar kilometraje and Más acciones in the bar on %s (CA12, RN5)",
      async (_width, setWidth) => {
        setWidth();
        await renderPage(createMockEmptyVehicle());
        expect(barIds()).toEqual(["update-mileage", "vehicle-menu-button"]);
        expect(screen.getByRole("button", { name: "Actualizar kilometraje" })).toHaveTextContent(
          /^Actualizar kilometraje$/
        );
        expect(document.getElementById("add-record")).toBeNull();
        expect(document.getElementById("download-logbook")).toBeNull();
        const empty = document.getElementById("empty-add-record");
        expect(empty).toHaveClass("action--primary");
        expect(getMain().querySelectorAll(".action--primary")).toHaveLength(1);
        expectInOrder([
          screen.getByRole("button", { name: "Actualizar kilometraje" }),
          menuButton(),
          screen.getByRole("heading", { level: 2, name: "Todavía no cargaste ningún service." }),
          empty!,
        ]);
      }
    );

    it("should have the two options in the menu, and Eliminar vehículo says No se puede deshacer.", async () => {
      await renderPage(createMockEmptyVehicle());
      await openVehicleMenu();
      expect(screen.getAllByRole("menuitem").map((item) => item.textContent)).toEqual([
        "Corregir patente",
        "Eliminar vehículo",
      ]);
      await userEvent.setup().click(screen.getByRole("menuitem", { name: "Eliminar vehículo" }));
      const dialog = await screen.findByRole("dialog");
      expect(dialog).toHaveAccessibleDescription("No se puede deshacer.");
    });

    it("should pass to the four buttons with the first service (CL13)", async () => {
      await renderPage(createMockEmptyVehicle());
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar service" }));
      await screen.findByRole("dialog", { name: "Agregar service" });
      await user.type(screen.getByLabelText("Kilometraje"), "50000");
      await user.type(screen.getByLabelText("Qué se hizo"), "Cambio de aceite");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByText("Service guardado.")).toBeInTheDocument();
      await waitFor(() => {
        expect(barIds()).toEqual([
          "add-record",
          "vehicle-menu-button",
          "update-mileage",
          "download-logbook",
        ]);
      });
      expect(document.getElementById("empty-add-record")).toBeNull();
    });

    it("should have no accessibility violations with the menu closed and open", async () => {
      const { container } = await renderPage(createMockEmptyVehicle());
      expect(await axe(container)).toHaveNoViolations();
      await openVehicleMenu();
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should show the empty state with its Agregar service, without the buttons above", async () => {
      await renderPage(createMockEmptyVehicle());
      expect(
        screen.getByRole("heading", { level: 2, name: "Todavía no cargaste ningún service." })
      ).toBeInTheDocument();
      expect(screen.getByText("Cargá el primero con el ticket del taller.")).toBeInTheDocument();
      const add = screen.getAllByRole("button", { name: "Agregar service" });
      expect(add).toHaveLength(1);
      expect(add[0]).toHaveAttribute("id", "empty-add-record");
      expect(add[0]?.querySelector("svg.lucide-plus")).toHaveClass("action__icon");
      expect(getMain().querySelector(".state-card svg.lucide-wrench")).toHaveClass("icon--state");
      expect(add[0]).toHaveClass("action--primary");
      expect(screen.queryByRole("button", { name: "Descargar libreta" })).not.toBeInTheDocument();
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(screen.getByText("Sin services")).toBeInTheDocument();
      expect(getMain().querySelectorAll(".action--primary")).toHaveLength(1);
    });

    it("should open the window Agregar service from the empty state", async () => {
      await renderPage(createMockEmptyVehicle());
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar service" }));
      expect(await screen.findByRole("dialog", { name: "Agregar service" })).toBeInTheDocument();
      expect(currentPath()).toBe("/vehicles/42/services/new");
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage(createMockEmptyVehicle());
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("windows (CA5)", () => {
    it.each([["Agregar service", "/vehicles/42/services/new", "Agregar service"]])(
      "should open %s at %s over the screen",
      async (button, path, title) => {
        await renderPage();
        const user = userEvent.setup();
        await user.click(screen.getByRole("button", { name: button }));
        expect(await screen.findByRole("dialog", { name: title })).toBeInTheDocument();
        expect(currentPath()).toBe(path);
        expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      }
    );

    it("should open Corregir patente from Más acciones at /vehicles/42/edit over the screen (CA7)", async () => {
      await renderPage();
      await openEditPlate();
      expect(currentPath()).toBe("/vehicles/42/edit");
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    });

    it("should keep ?page=2&year=2024 when Corregir patente opens from the menu", async () => {
      await renderPage(
        createMockVehicle({
          records: Array.from({ length: 37 }, (_, index) => ({
            id: index + 1,
            date: `2024-${String((index % 12) + 1).padStart(2, "0")}-10`,
            km: (index + 1) * 5000,
            workDone: `Service ${index + 1}`,
            costCents: null,
          })),
        }),
        ["/vehicles", "/vehicles/42?page=2&year=2024"]
      );
      await waitForRecords();
      await openEditPlate();
      expect(currentPath()).toBe("/vehicles/42/edit");
      expect(currentSearch()).toBe("?page=2&year=2024");
    });

    describe("the focus when Corregir patente closes (CA7, CL9)", () => {
      const expectFocusOnMenuButton = async (): Promise<void> => {
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });
        await waitFor(() => {
          expect(menuButton()).toHaveFocus();
        });
        expect(currentPath()).toBe("/vehicles/42");
      };

      it("should go to Más acciones with Cancelar", async () => {
        await renderPage();
        const user = await openEditPlate();
        await user.click(
          within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" })
        );
        await expectFocusOnMenuButton();
      });

      it("should go to Más acciones with the X", async () => {
        await renderPage();
        const user = await openEditPlate();
        await user.click(
          within(screen.getByRole("dialog")).getByRole("button", { name: "Cerrar" })
        );
        await expectFocusOnMenuButton();
      });

      it("should go to Más acciones with Escape", async () => {
        await renderPage();
        await openEditPlate();
        fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
        await expectFocusOnMenuButton();
      });

      it("should go to Más acciones with Atrás", async () => {
        await renderPage();
        await openEditPlate();
        await goBack();
        await expectFocusOnMenuButton();
      });

      it("should go to Más acciones after saving, with Patente corregida.", async () => {
        mockedService.updatePlate.mockResolvedValue(apiOk({ id: 42, plate: "AC 456 DE" }));
        await renderPage();
        const user = await openEditPlate();
        const input = screen.getByLabelText("Patente");
        await user.clear(input);
        await user.type(input, "AC 456 DE");
        await user.click(screen.getByRole("button", { name: "Guardar" }));
        expect(await screen.findByText("Patente corregida.")).toBeInTheDocument();
        await expectFocusOnMenuButton();
        expect(menuButton()).toHaveAccessibleName("Más acciones para AC 456 DE");
      });
    });

    it("should open Editar service at /vehicles/42/services/1/edit", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(
        within(getItemByKm("45.200 km")).getByRole("button", { name: /^Editar service del / })
      );
      expect(await screen.findByRole("dialog", { name: "Editar service" })).toBeInTheDocument();
      expect(currentPath()).toBe("/vehicles/42/services/1/edit");
    });
  });

  describe("keyboard and screen readers (US4 of v10)", () => {
    const byId = (id: string): HTMLElement => {
      const element = document.getElementById(id);
      if (!element) throw new Error(`sin ${id}`);
      return element;
    };

    const searchbox = (): HTMLElement =>
      screen.getByRole("searchbox", { name: "Buscar en los services" });

    const setTablet = (): void => {
      setMediaQuery(WIDE_SCREEN_QUERY, true);
    };

    const setDesktop = (): void => {
      setMediaQuery(WIDE_SCREEN_QUERY, true);
      setMediaQuery(DESKTOP_QUERY, true);
    };

    const tabFromBackLink = async (count: number): Promise<Element[]> => {
      const user = userEvent.setup();
      act(() => {
        screen.getByRole("link", { name: "Mis vehículos" }).focus();
      });
      const visited: Element[] = [];
      for (let step = 0; step < count; step += 1) {
        await user.tab();
        if (document.activeElement) visited.push(document.activeElement);
      }
      return visited;
    };

    it.each([
      ["a phone", (): void => undefined],
      ["a tablet", setTablet],
    ])("should follow the visible order with Tab on %s (CA10)", async (_width, setWidth) => {
      setWidth();
      await renderPage();
      const visited = await tabFromBackLink(5);
      expect(visited).toEqual([
        byId("add-record"),
        byId("vehicle-menu-button"),
        byId("update-mileage"),
        byId("download-logbook"),
        searchbox(),
      ]);
    });

    it("should follow the visible order with Tab on a computer (CA10)", async () => {
      setDesktop();
      await renderPage();
      const visited = await tabFromBackLink(5);
      expect(visited).toEqual([
        byId("add-record"),
        byId("update-mileage"),
        byId("download-logbook"),
        byId("vehicle-menu-button"),
        searchbox(),
      ]);
    });

    it("should follow the visible order with Tab without services", async () => {
      await renderPage(createMockEmptyVehicle());
      const visited = await tabFromBackLink(3);
      expect(visited).toEqual([
        byId("update-mileage"),
        byId("vehicle-menu-button"),
        byId("empty-add-record"),
      ]);
    });

    it("should open the menu with Enter on Corregir patente and move with the down arrow", async () => {
      await renderPage();
      const user = userEvent.setup();
      act(() => {
        menuButton().focus();
      });
      await user.keyboard("{Enter}");
      await waitFor(() => {
        expect(screen.getByRole("menuitem", { name: "Corregir patente" })).toHaveFocus();
      });
      await user.keyboard("{ArrowDown}");
      expect(screen.getByRole("menuitem", { name: "Eliminar vehículo" })).toHaveFocus();
    });

    it.each([
      ["a phone", (): void => undefined, "update-mileage", createMockVehicle],
      ["a computer", setDesktop, "search", createMockVehicle],
      [
        "a vehicle without services",
        (): void => undefined,
        "empty-add-record",
        createMockEmptyVehicle,
      ],
    ])(
      "should close the menu with Tab and go on after Más acciones on %s (CL7)",
      async (_case, setWidth, nextId, createVehicle) => {
        setWidth();
        await renderPage(createVehicle());
        const user = await openVehicleMenu();
        await user.tab();
        await waitFor(() => {
          expect(menuButton()).toHaveAttribute("aria-expanded", "false");
        });
        const next = nextId === "search" ? searchbox() : byId(nextId);
        expect(next).toHaveFocus();
      }
    );

    it("should announce the menu button, its state and the list with the plate (RN3)", async () => {
      await renderPage();
      const button = screen.getByRole("button", { name: "Más acciones para AB 123 CD" });
      expect(button).toHaveAttribute("aria-haspopup", "menu");
      expect(button).toHaveAttribute("aria-expanded", "false");
      await openVehicleMenu();
      expect(button).toHaveAttribute("aria-expanded", "true");
      const menu = screen.getByRole("menu", { name: "Más acciones para AB 123 CD" });
      expect(within(menu).getAllByRole("menuitem")).toHaveLength(2);
      expect(within(menu).getByRole("separator")).not.toHaveAttribute("role", "menuitem");
    });

    it("should announce the full names of Kilometraje and Libreta on a phone (CA5)", async () => {
      await renderPage();
      expect(byId("update-mileage")).toHaveAccessibleName("Actualizar kilometraje");
      expect(byId("download-logbook")).toHaveAccessibleName("Descargar libreta");
      expect(
        byId("update-mileage").querySelector('[aria-hidden="true"]:not(svg)')
      ).toHaveTextContent(/^Kilometraje$/);
      expect(
        byId("download-logbook").querySelector('[aria-hidden="true"]:not(svg)')
      ).toHaveTextContent(/^Libreta$/);
    });

    it("should not have a positive tabindex in the screen", async () => {
      await renderPage();
      await openVehicleMenu();
      const positive = Array.from(document.querySelectorAll("[tabindex]")).filter(
        (element) => Number(element.getAttribute("tabindex")) > 0
      );
      expect(positive).toEqual([]);
    });
  });

  describe("a tap on another button with the menu open (escenario 5 of US2, CL7 of v6)", () => {
    it("should close the menu and open Agregar service with that same tap, without dead steps", async () => {
      await renderPage();
      const user = await openVehicleMenu();
      await waitFor(() => {
        expect(probeState).toEqual({ confirm: true });
      });

      await user.click(screen.getByRole("button", { name: "Agregar service" }));

      expect(await screen.findByRole("dialog", { name: "Agregar service" })).toBeInTheDocument();
      expect(currentPath()).toBe("/vehicles/42/services/new");
      expect(menuButton()).toHaveAttribute("aria-expanded", "false");

      await goBack();
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(currentPath()).toBe("/vehicles/42");
      expect(menuButton()).toHaveAttribute("aria-expanded", "false");

      await goBack();
      expect(currentPath()).toBe("/vehicles");
    });
  });

  describe("current mileage card (RN4 of v9)", () => {
    const mileage = { km: 52300, date: "2026-12-08" };

    const getCard = (): HTMLElement => {
      const card = getMain().querySelector<HTMLElement>(".mileage-card");
      if (!card) throw new Error("sin tarjeta");
      return card;
    };

    const records2024 = (): Vehicle["records"] =>
      Array.from({ length: 37 }, (_, index) => {
        const n = index + 1;
        return {
          id: n,
          date: `${n <= 12 ? 2024 : 2015 + (n % 9)}-${String((n % 12) + 1).padStart(2, "0")}-10`,
          km: n * 5000,
          workDone: `Service ${n}`,
          costCents: null,
        };
      });

    it("should go after the plate, the count and the last service, and before the buttons", async () => {
      await renderPage(createMockVehicle({ currentMileage: mileage }));
      expectInOrder([
        screen.getByRole("heading", { level: 1, name: "AB 123 CD" }),
        screen.getByText("3 services"),
        screen.getByText(/^Último:/),
        getCard(),
        screen.getByRole("button", { name: "Agregar service" }),
        screen.getByRole("button", { name: "Actualizar kilometraje" }),
        screen.getByRole("button", { name: "Descargar libreta" }),
        screen.getByRole("list"),
      ]);
      expect(getCard().previousElementSibling).toHaveClass("vehicle-page__top");
    });

    it.each([
      [
        "with current mileage",
        createMockVehicle({ currentMileage: { km: 52300, date: "2026-12-08" } }),
      ],
      ["without current mileage", createMockVehicle()],
      ["without services", createMockEmptyVehicle()],
    ])("should not have buttons in the card %s (RN4 of v10, CA11)", async (_case, vehicle) => {
      await renderPage(vehicle);
      expect(within(getCard()).queryAllByRole("button")).toEqual([]);
      expect(getCard().nextElementSibling).toHaveClass("vehicle-actions");
    });

    it("should open the window from Actualizar kilometraje of the bar", async () => {
      await renderPage();
      const button = screen.getByRole("button", { name: "Actualizar kilometraje" });
      expect(button.closest(".vehicle-actions")).not.toBeNull();
      expect(button).toHaveAttribute("id", "update-mileage");
    });

    it("should give the focus back to Actualizar kilometraje of the bar when the window closes", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Actualizar kilometraje" }));
      const dialog = await screen.findByRole("dialog", { name: "Actualizar kilometraje" });
      await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      await waitFor(() => {
        expect(document.getElementById("update-mileage")).toHaveFocus();
      });
      expect(currentPath()).toBe("/vehicles/42");
    });

    it("should go before the empty state without services", async () => {
      await renderPage(createMockEmptyVehicle());
      expectInOrder([
        screen.getByText("Sin services"),
        getCard(),
        screen.getByRole("heading", { level: 2, name: "Todavía no cargaste ningún service." }),
      ]);
    });

    it("should show the current mileage of the view", async () => {
      await renderPage(createMockVehicle({ currentMileage: mileage }));
      expect(within(getCard()).getByText("52.300 km")).toBeInTheDocument();
      expect(within(getCard()).getByText("Actualizado el 08/12/2026")).toBeInTheDocument();
      expect(within(getCard()).queryByText("Sin cargar")).not.toBeInTheDocument();
    });

    it("should show Sin cargar without current mileage", async () => {
      await renderPage();
      expect(within(getCard()).getByText("Sin cargar")).toBeInTheDocument();
      expect(within(getCard()).queryByText(/km$/)).not.toBeInTheDocument();
    });

    it("should open Actualizar kilometraje at /vehicles/42/mileage over the screen", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Actualizar kilometraje" }));
      expect(
        await screen.findByRole("dialog", { name: "Actualizar kilometraje" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/vehicles/42/mileage");
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
    });

    it("should keep ?page=2&year=2024 when opening the window", async () => {
      await renderPage(createMockVehicle({ records: records2024() }), [
        "/vehicles",
        "/vehicles/42?page=2&year=2024",
      ]);
      await waitForRecords();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Actualizar kilometraje" }));
      await screen.findByRole("dialog", { name: "Actualizar kilometraje" });
      expect(currentPath()).toBe("/vehicles/42/mileage");
      expect(currentSearch()).toBe("?page=2&year=2024");
    });

    it("should take the fixed message away when opening the window", async () => {
      await renderPage();
      await showServiceDeletedElsewhere();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Actualizar kilometraje" }));
      await screen.findByRole("dialog", { name: "Actualizar kilometraje" });
      expect(screen.queryByText(serviceDeletedElsewhere)).not.toBeInTheDocument();
    });

    const addService = async (km: string, date: string): Promise<void> => {
      const user = userEvent.setup();
      await user.click(screen.getAllByRole("button", { name: "Agregar service" })[0]!);
      await screen.findByRole("dialog", { name: "Agregar service" });
      const dateField = screen.getByLabelText("Fecha");
      await user.clear(dateField);
      await user.type(dateField, date);
      await user.type(screen.getByLabelText("Kilometraje"), km);
      await user.type(screen.getByLabelText("Qué se hizo"), "Cambio de pastillas");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
    };

    it("should show the raised mileage after adding a service with more km, with the usual toast only (escenario 1 of US2)", async () => {
      await renderPage(createMockVehicle({ currentMileage: { km: 52300, date: "2026-12-01" } }));
      await addService("55000", "20/11/2026");
      expect(await screen.findByText("Service guardado.")).toBeInTheDocument();
      await waitFor(() => {
        expect(within(getCard()).getByText("55.000 km")).toBeInTheDocument();
      });
      expect(within(getCard()).getByText("Actualizado el 20/11/2026")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      expect(screen.queryByText("Kilometraje actualizado.")).not.toBeInTheDocument();
    });

    it("should keep the card after adding a service with fewer km (CA9)", async () => {
      await renderPage(createMockVehicle({ currentMileage: { km: 52300, date: "2026-12-01" } }));
      await addService("45000", "20/11/2026");
      expect(await screen.findByText("Service guardado.")).toBeInTheDocument();
      await waitForRecords();
      expect(within(getCard()).getByText("52.300 km")).toBeInTheDocument();
      expect(within(getCard()).getByText("Actualizado el 01/12/2026")).toBeInTheDocument();
    });

    it("should show the raised mileage after editing the km of a service above it, with Service actualizado. only (CL3)", async () => {
      await renderPage(createMockVehicle({ currentMileage: { km: 52300, date: "2026-12-01" } }));
      const user = userEvent.setup();
      await user.click(
        within(getItemByKm("45.200 km")).getByRole("button", { name: /^Editar service del / })
      );
      await screen.findByRole("dialog", { name: "Editar service" });
      const km = screen.getByLabelText("Kilometraje");
      await user.clear(km);
      await user.type(km, "60000");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByText("Service actualizado.")).toBeInTheDocument();
      await waitFor(() => {
        expect(within(getCard()).getByText("60.000 km")).toBeInTheDocument();
      });
      expect(within(getCard()).getByText("Actualizado el 15/03/2026")).toBeInTheDocument();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("should have no accessibility violations with the card", async () => {
      const { container } = await renderPage(createMockVehicle({ currentMileage: mileage }));
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("download", () => {
    it("should ask for the vehicle and build the logbook with that response", async () => {
      await renderPage();
      const latest = {
        ...createMockVehicle(),
        records: [
          ...createMockVehicle().records,
          {
            id: 4,
            date: "2026-11-20",
            km: 50000,
            workDone: "Cambio de pastillas",
            costCents: null,
          },
        ],
      };
      mockedService.getVehicle.mockResolvedValue(apiOk(latest));
      const bytes = new Uint8Array([1, 2, 3]);
      jest.mocked(LogbookPdfService.renderLogbookPdf).mockResolvedValue(bytes);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      await waitFor(() => {
        expect(DownloadService.downloadFile).toHaveBeenCalledWith(
          bytes,
          "guantera-AB123CD.pdf",
          "application/pdf"
        );
      });
      expect(mockedService.getVehicle).toHaveBeenCalledTimes(1);
      expect(mockedService.getVehicle).toHaveBeenLastCalledWith(42);
      const content = jest.mocked(LogbookPdfService.renderLogbookPdf).mock.calls[0]?.[0];
      expect(content?.pages).toHaveLength(4);
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
    });

    it("should build the cover with the saved mileage of the response, not the one on the screen (escenario 3 of US4, RN6)", async () => {
      const saved = createMockVehicle({ currentMileage: { km: 52300, date: "2026-12-08" } });
      await renderPage(saved);
      expect(screen.getByText("52.300 km")).toBeInTheDocument();
      mockedService.getVehicle.mockResolvedValue(
        apiOk(createMockVehicle({ currentMileage: { km: 55000, date: "2026-12-09" } }))
      );
      jest.mocked(LogbookPdfService.renderLogbookPdf).mockResolvedValue(new Uint8Array([1]));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      await waitFor(() => {
        expect(DownloadService.downloadFile).toHaveBeenCalledTimes(1);
      });
      const content = jest.mocked(LogbookPdfService.renderLogbookPdf).mock.calls[0]?.[0];
      expect(content?.cover.mileage).toBe("Kilometraje actual: 55.000 km, al 09/12/2026");
    });

    it("should say Preparando libreta… in the button and build a single logbook with two taps (RN5, FR-017)", async () => {
      const { container } = await renderPage();
      const pending = deferred<ApiResult<Vehicle>>();
      mockedService.getVehicle.mockReturnValue(pending.promise);
      jest.mocked(LogbookPdfService.renderLogbookPdf).mockResolvedValue(new Uint8Array([1]));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      const button = screen.getByRole("button", { name: "Preparando libreta…" });
      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(button).toHaveAttribute("id", "download-logbook");
      expect(button).toHaveClass("action--secondary");
      expect(button.querySelector('span[aria-hidden="true"]')).toHaveTextContent(/^Preparando…$/);
      expect(document.getElementById("download-status")).toBeNull();
      await user.click(button);
      expect(mockedService.getVehicle).toHaveBeenCalledTimes(1);
      expect(await axe(container)).toHaveNoViolations();
      await act(async () => {
        pending.resolve(apiOk(createMockVehicle()));
        await pending.promise;
      });
      await waitFor(() => {
        expect(DownloadService.downloadFile).toHaveBeenCalledTimes(1);
      });
      expect(LogbookPdfService.renderLogbookPdf).toHaveBeenCalledTimes(1);
      expect(await screen.findByRole("button", { name: "Descargar libreta" })).not.toHaveAttribute(
        "aria-disabled"
      );
    });

    it("should show downloadError next to the button in an alert without connection, and enable it again", async () => {
      await renderPage();
      mockedService.getVehicle.mockResolvedValue(apiNetworkError());
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(downloadError);
      expectAlertMessage(alert, "vehicle-page__alert");
      expectInOrder([screen.getByRole("button", { name: "Descargar libreta" }), alert]);
      expectInOrder([alert, screen.getByRole("searchbox")]);
      expect(alert.previousElementSibling).toHaveClass("vehicle-actions");
      expect(DownloadService.downloadFile).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: "Descargar libreta" })).not.toHaveAttribute(
        "aria-disabled"
      );
    });

    it("should show downloadError if building the PDF fails", async () => {
      await renderPage();
      jest.mocked(LogbookPdfService.renderLogbookPdf).mockRejectedValue(new Error("pdf"));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(downloadError);
      expect(DownloadService.downloadFile).not.toHaveBeenCalled();
    });

    it("should pass to the state without services when the server no longer has them, without building anything (R13)", async () => {
      await renderPage();
      mockedService.getVehicle.mockResolvedValue(apiOk(createMockEmptyVehicle()));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      expect(
        await screen.findByRole("heading", {
          level: 2,
          name: "Todavía no cargaste ningún service.",
        })
      ).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Descargar libreta" })).not.toBeInTheDocument();
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(screen.getByText("Sin services")).toBeInTheDocument();
      expect(LogbookPdfService.renderLogbookPdf).not.toHaveBeenCalled();
      expect(DownloadService.downloadFile).not.toHaveBeenCalled();
    });

    it("should go to Mis vehículos with vehicleDeletedElsewhere and not download on vehicleNotFound (CA15)", async () => {
      await renderPage();
      mockedService.getVehicle.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/vehicles");
      expect(screen.getByRole("alert")).toHaveTextContent(vehicleDeletedElsewhere);
      expect(LogbookPdfService.renderLogbookPdf).not.toHaveBeenCalled();
      expect(DownloadService.downloadFile).not.toHaveBeenCalled();
    });

    it("should replace Mis vehículos with the vehicle in the history on vehicleNotFound", async () => {
      await renderPage();
      mockedService.getVehicle.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
      await goBack();
      expect(currentPath()).toBe("/vehicles");
    });
  });

  describe("logbook of each vehicle (US4 de v3)", () => {
    const motorcycle: Vehicle = {
      id: 57,
      plate: "A 123 BCD",
      currentMileage: null,
      records: createMockVehicle().records.slice(0, 2),
    };

    const download = async (): Promise<void> => {
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
    };

    beforeEach(() => {
      jest.mocked(LogbookPdfService.renderLogbookPdf).mockResolvedValue(new Uint8Array([1]));
    });

    it("should build the logbook of AB 123 CD with getVehicle(42) and never getMe (escenario 1)", async () => {
      await renderPage();
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
      await download();
      await waitFor(() => {
        expect(DownloadService.downloadFile).toHaveBeenCalledTimes(1);
      });
      expect(mockedService.getVehicle).toHaveBeenLastCalledWith(42);
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
      const content = jest.mocked(LogbookPdfService.renderLogbookPdf).mock.calls[0]?.[0];
      expect(content?.cover.plate).toBe("AB 123 CD");
      expect(content?.cover.recordCount).toBe("3 services registrados");
      expect(content?.totalPages).toBe(4);
      expect(jest.mocked(DownloadService.downloadFile).mock.calls[0]?.[1]).toBe(
        "guantera-AB123CD.pdf"
      );
    });

    it("should build the logbook of A 123 BCD with only its services (escenario 2)", async () => {
      await renderPage(motorcycle, ["/vehicles", "/vehicles/57"]);
      await download();
      await waitFor(() => {
        expect(DownloadService.downloadFile).toHaveBeenCalledTimes(1);
      });
      expect(mockedService.getVehicle).toHaveBeenLastCalledWith(57);
      const content = jest.mocked(LogbookPdfService.renderLogbookPdf).mock.calls[0]?.[0];
      expect(content?.cover.plate).toBe("A 123 BCD");
      expect(content?.cover.recordCount).toBe("2 services registrados");
      expect(content?.totalPages).toBe(3);
      expect(jest.mocked(DownloadService.downloadFile).mock.calls[0]?.[1]).toBe(
        "guantera-A123BCD.pdf"
      );
    });

    it("should not offer the logbook of a vehicle without services (escenario 3, CL2)", async () => {
      await renderPage({ id: 61, plate: "123 ABC", currentMileage: null, records: [] }, [
        "/vehicles",
        "/vehicles/61",
      ]);
      expect(screen.queryByRole("button", { name: "Descargar libreta" })).not.toBeInTheDocument();
      expect(LogbookPdfService.renderLogbookPdf).not.toHaveBeenCalled();
    });

    it("should use the response of getVehicle and not the state (CA12)", async () => {
      await renderPage();
      mockedService.getVehicle.mockResolvedValue(
        apiOk({
          ...createMockVehicle(),
          records: [
            ...createMockVehicle().records,
            { id: 4, date: "2026-11-20", km: 50000, workDone: "Desde el celular", costCents: null },
          ],
        })
      );
      await download();
      await waitFor(() => {
        expect(DownloadService.downloadFile).toHaveBeenCalledTimes(1);
      });
      const content = jest.mocked(LogbookPdfService.renderLogbookPdf).mock.calls[0]?.[0];
      expect(content?.cover.recordCount).toBe("4 services registrados");
      expect(content?.pages.some((page) => page.workDone === "Desde el celular")).toBe(true);
    });
  });

  describe("delete record (RN8, CA33)", () => {
    it("should open the confirmation with the title and the text of RN8", async () => {
      await renderPage();
      await openDeleteRecord("45.000 km");
      const dialog = screen.getByRole("dialog");
      expect(dialog).toHaveAttribute("open");
      expect(dialog).toHaveAccessibleName("¿Eliminar este service?");
      expect(dialog).toHaveAccessibleDescription("15/03/2026 · 45.000 km. No se puede deshacer.");
      expect(within(dialog).getByRole("button", { name: "Eliminar" })).toHaveClass(
        "action--danger"
      );
    });

    it("should start with the focus on Cancelar", async () => {
      await renderPage();
      await openDeleteRecord("45.000 km");
      expect(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" })
      ).toHaveFocus();
    });

    it("should keep the record with Cancelar, stay on the screen and focus the opener", async () => {
      await renderPage();
      const opener = within(getItemByKm("45.000 km")).getByRole("button", {
        name: /^Eliminar service del /,
      });
      await openDeleteRecord("45.000 km");
      const user = userEvent.setup();
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" })
      );
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
      expect(opener).toHaveFocus();
      expect(currentPath()).toBe("/vehicles/42");
      expect(probeState).toBeNull();
      expect(mockedService.deleteRecord).not.toHaveBeenCalled();
    });

    it("should keep the record with Escape and stay on the screen", async () => {
      await renderPage();
      await openDeleteRecord("45.000 km");
      fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(currentPath()).toBe("/vehicles/42");
      expect(mockedService.deleteRecord).not.toHaveBeenCalled();
    });

    it("should keep the record with Atrás and stay on the screen (CL28)", async () => {
      await renderPage();
      await openDeleteRecord("45.000 km");
      await goBack();
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(currentPath()).toBe("/vehicles/42");
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(mockedService.deleteRecord).not.toHaveBeenCalled();
    });

    it("should show Eliminando… while waiting, then remove it with Service eliminado. and focus the h1", async () => {
      await renderPage();
      const pending = deferred<ApiResult<null>>();
      const remove = mockedService.deleteRecord.getMockImplementation();
      mockedService.deleteRecord.mockImplementationOnce((vehicleId, id) =>
        pending.promise.then(() => remove!(vehicleId, id))
      );
      await confirmDeleteRecord("45.000 km");
      expect(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminando…" })
      ).toHaveAttribute("aria-disabled", "true");
      await act(async () => {
        pending.resolve(apiOk(null, 204));
        await pending.promise;
      });
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(mockedService.deleteRecord).toHaveBeenCalledWith(42, 3);
      expect(screen.queryByText("45.000 km")).not.toBeInTheDocument();
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(2);
      expect(await screen.findByText("Service eliminado.")).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toHaveFocus();
      expect(currentPath()).toBe("/vehicles/42");
      expect(probeState).toBeNull();
    });

    it("should close the confirmation and show saveError without connection", async () => {
      await renderPage();
      mockedService.deleteRecord.mockResolvedValue(apiNetworkError());
      await confirmDeleteRecord("45.000 km");
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.getByRole("alert")).toHaveTextContent(saveError);
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
      expect(probeState).toBeNull();
    });

    it("should go to Mis vehículos with vehicleDeletedElsewhere when the vehicle was deleted", async () => {
      await renderPage();
      mockedService.deleteRecord.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      await confirmDeleteRecord("45.000 km");
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(screen.getByRole("alert")).toHaveTextContent(vehicleDeletedElsewhere);
    });

    it("should have no accessibility violations with the confirmation open", async () => {
      const { container } = await renderPage();
      await openDeleteRecord("45.000 km");
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("delete vehicle (RN8, CL18)", () => {
    it("should open the confirmation with the title and the text of RN8", async () => {
      await renderPage();
      await openDeleteVehicle();
      const dialog = screen.getByRole("dialog");
      expect(dialog).toHaveAccessibleName("¿Eliminar AB 123 CD?");
      expect(dialog).toHaveAccessibleDescription(
        "También se borran sus 3 services. No se puede deshacer. Si querés una copia, descargá la libreta antes."
      );
      expect(within(dialog).getByRole("button", { name: "Eliminar vehículo" })).toHaveClass(
        "action--danger"
      );
    });

    it("should say No se puede deshacer. for a vehicle without services", async () => {
      await renderPage(createMockEmptyVehicle());
      await openDeleteVehicle();
      expect(screen.getByRole("dialog")).toHaveAccessibleDescription("No se puede deshacer.");
    });

    it("should keep everything with Cancelar and focus Más acciones (CA8)", async () => {
      await renderPage();
      const opener = menuButton();
      await openDeleteVehicle();
      const user = userEvent.setup();
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" })
      );
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(opener).toHaveFocus();
      expect(mockedService.deleteVehicle).not.toHaveBeenCalled();
    });

    it("should go to Mis vehículos with replace and show Vehículo eliminado.", async () => {
      await renderPage();
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      await confirmDeleteVehicle();
      expect(mockedService.deleteVehicle).toHaveBeenCalledWith(42);
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/vehicles");
      expect(await screen.findByText("Vehículo eliminado.")).toBeInTheDocument();
      expect(screen.queryByText(vehicleDeletedElsewhere)).not.toBeInTheDocument();
    });

    it("should not show the deleted vehicle nor the confirmation with Atrás after deleting it", async () => {
      await renderPage();
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      await confirmDeleteVehicle();
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
      await goBack();
      expect(currentPath()).toBe("/vehicles");
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { level: 1, name: "AB 123 CD" })
      ).not.toBeInTheDocument();
    });

    it("should go to Mis vehículos with vehicleDeletedElsewhere on vehicleNotFound", async () => {
      await renderPage();
      mockedService.deleteVehicle.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      await confirmDeleteVehicle();
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/vehicles");
      expect(screen.getByRole("alert")).toHaveTextContent(vehicleDeletedElsewhere);
    });

    it("should close the confirmation and show saveError without connection", async () => {
      await renderPage();
      mockedService.deleteVehicle.mockResolvedValue(apiNetworkError());
      await confirmDeleteVehicle();
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.getByRole("alert")).toHaveTextContent(saveError);
      expectAlertMessage(screen.getByRole("alert"), "vehicle-page__alert");
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      await waitFor(() => {
        expect(menuButton()).toHaveFocus();
      });
    });

    it("should go to Mis vehículos with Vehículo eliminado. when the server answers 204 for a vehicle already gone (CL2)", async () => {
      await renderPage();
      await openVehicleMenu();
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      const user = userEvent.setup();
      await user.click(screen.getByRole("menuitem", { name: "Eliminar vehículo" }));
      const dialog = await screen.findByRole("dialog");
      await user.click(within(dialog).getByRole("button", { name: "Eliminar vehículo" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(await screen.findByText("Vehículo eliminado.")).toBeInTheDocument();
      expect(screen.queryByText(vehicleDeletedElsewhere)).not.toBeInTheDocument();
    });

    it("should have no accessibility violations with the confirmation open", async () => {
      const { container } = await renderPage();
      await openDeleteVehicle();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("history of the confirmations (CL28)", () => {
    it("should not leave the vehicle with Atrás while a confirmation is open", async () => {
      await renderPage();
      await openDeleteVehicle();
      await goBack();
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(currentPath()).toBe("/vehicles/42");
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      await goBack();
      expect(currentPath()).toBe("/vehicles");
    });

    it("should not open any confirmation when it mounts over an entry with { confirm: true }", async () => {
      await renderPage(createMockVehicle(), [
        "/vehicles",
        { pathname: "/vehicles/42", state: { confirm: true } },
      ]);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  describe("serviceDeletedElsewhere (FR-016, CL24)", () => {
    it("should show the message from NoticeContext above the list", async () => {
      await renderPage();
      await showServiceDeletedElsewhere();
      expectInOrder([screen.getByRole("alert"), screen.getByRole("list")]);
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(screen.queryByText("Rotación de cubiertas")).not.toBeInTheDocument();
    });

    it("should clear the message after deleting another service", async () => {
      await renderPage();
      await showServiceDeletedElsewhere();
      await confirmDeleteRecord("45.200 km");
      await waitFor(() => {
        expect(screen.queryByText("45.200 km")).not.toBeInTheDocument();
      });
      expect(screen.queryByText(serviceDeletedElsewhere)).not.toBeInTheDocument();
    });

    it("should not show the message again after opening and closing another window", async () => {
      await renderPage();
      await showServiceDeletedElsewhere();
      const user = userEvent.setup();
      await user.click(
        within(getItemByKm("45.200 km")).getByRole("button", { name: /^Editar service del / })
      );
      await screen.findByRole("dialog", { name: "Editar service" });
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.queryByText(serviceDeletedElsewhere)).not.toBeInTheDocument();
      expect(mockedService.getVehicle).not.toHaveBeenCalled();
    });

    it("should have no accessibility violations with the message", async () => {
      const { container } = await renderPage();
      await showServiceDeletedElsewhere();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("search in the server (US3 de v4)", () => {
    const searchVehicle = (): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      currentMileage: null,
      records: [
        {
          id: 1,
          date: "2026-03-15",
          km: 45000,
          workDone: "Cambio de aceite y filtro",
          costCents: null,
        },
        {
          id: 2,
          date: "2026-01-10",
          km: 40000,
          workDone: "Rotación de cubiertas",
          costCents: null,
        },
      ],
    });

    const visibleWorkDone = (): string[] =>
      within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((item) => item.querySelector(".service-record-item__work-done")?.textContent ?? "");

    it("should put the search below the buttons and above the list", async () => {
      await renderPage(searchVehicle());
      expectInOrder([
        screen.getByRole("button", { name: "Descargar libreta" }),
        screen.getByRole("searchbox"),
        screen.getByRole("list"),
      ]);
    });

    it.each(["aceite", "ACEITE", "acei", "cambio aceite", "filtro aceite"])(
      "should show only Cambio de aceite y filtro with %p and the count (CA23)",
      async (query) => {
        await renderPage(searchVehicle());
        await typeSearch(query);
        expect(visibleWorkDone()).toEqual(["Cambio de aceite y filtro"]);
        expect(screen.getByText("Mostrando 1 de 2 services")).toHaveAttribute("role", "status");
        expectNoIcon(screen.getByText("Mostrando 1 de 2 services"));
      }
    );

    it("should show the state without results with Limpiar filtros and without the count (CA24, CL16)", async () => {
      await renderPage(searchVehicle());
      await typeSearch("correa");
      expect(
        screen.getByRole("heading", { level: 2, name: "No hay services que coincidan." })
      ).toBeInTheDocument();
      expect(screen.getByText("Probá con otra palabra o con otro año.")).toBeInTheDocument();
      expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      const clear = screen.getAllByRole("button", { name: "Limpiar filtros" });
      expect(clear).toHaveLength(1);
      expect(clear[0]).toHaveClass("action--secondary");
      expect(clear[0]?.querySelector("svg.lucide-x")).toHaveClass("icon--control", "action__icon");
      expect(getMain().querySelector(".state-card svg.lucide-search-x")).toHaveClass("icon--state");
    });

    it("should show everything again and focus the search with Limpiar filtros", async () => {
      await renderPage(searchVehicle());
      await typeSearch("correa");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
      await waitForRecords();
      expect(visibleWorkDone()).toHaveLength(2);
      const box = screen.getByRole("searchbox");
      expect(box).toHaveValue("");
      expect(box).toHaveFocus();
      expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
    });

    it("should clear from the count with Limpiar filtros", async () => {
      await renderPage(searchVehicle());
      await typeSearch("aceite");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
      await waitForRecords();
      expect(visibleWorkDone()).toHaveLength(2);
      expect(screen.getByRole("searchbox")).toHaveFocus();
    });

    it("should not show the search without services (CL2)", async () => {
      await renderPage(createMockEmptyVehicle());
      expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    });

    it("should take out a service that no longer matches after editing it (CL4)", async () => {
      await renderPage(searchVehicle());
      await typeSearch("aceite");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: /^Editar service del / }));
      await screen.findByRole("dialog", { name: "Editar service" });
      const workDone = screen.getByLabelText("Qué se hizo");
      await user.clear(workDone);
      await user.type(workDone, "Rotación de cubiertas");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByText("Service actualizado.")).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 2, name: "No hay services que coincidan." })
      ).toBeInTheDocument();
      expect(screen.getByRole("searchbox")).toHaveValue("aceite");
    });

    it("should change the count after adding a service that does not match (CL5)", async () => {
      jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0), advanceTimers: true });
      await renderPage(searchVehicle());
      await typeSearch("aceite");
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.click(screen.getByRole("button", { name: "Agregar service" }));
      await screen.findByRole("dialog", { name: "Agregar service" });
      await user.type(screen.getByLabelText("Kilometraje"), "50000");
      await user.type(screen.getByLabelText("Qué se hizo"), "Cambio de pastillas");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByText("Service guardado.")).toBeInTheDocument();
      expect(screen.getByText("Mostrando 1 de 3 services")).toBeInTheDocument();
      expect(visibleWorkDone()).toEqual(["Cambio de aceite y filtro"]);
      jest.useRealTimers();
    });

    it("should keep the search after opening and closing a window (CL27)", async () => {
      await renderPage(searchVehicle());
      await typeSearch("aceite");
      const calls = mockedService.searchRecords.mock.calls.length;
      const user = await openEditPlate();
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.getByRole("searchbox")).toHaveValue("aceite");
      expect(visibleWorkDone()).toEqual(["Cambio de aceite y filtro"]);
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(calls);
    });

    it("should start empty in another vehicle (CL27)", async () => {
      serveVehicles([searchVehicle(), { ...searchVehicle(), id: 57, plate: "A 123 BCD" }]);
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      renderAt(["/vehicles", "/vehicles/42"]);
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      await typeSearch("aceite");
      await act(async () => {
        await probeNavigate?.("/vehicles/57");
      });
      await screen.findByRole("heading", { level: 1, name: "A 123 BCD" });
      expect(screen.getByRole("searchbox")).toHaveValue("");
      expect(visibleWorkDone()).toHaveLength(2);
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(57, {
        page: 1,
        query: "",
        year: null,
      });
    });

    it("should show a work done of 500 characters in 20 lines complete (CL8)", async () => {
      const long = Array.from(
        { length: 20 },
        (_, index) => `${String(index + 1).padStart(2, "0")} ${"x".repeat(21)}`
      ).join("\n");
      await renderPage({
        id: 42,
        plate: "AB 123 CD",
        currentMileage: null,
        records: [{ id: 1, date: "2026-03-15", km: 45000, workDone: long, costCents: null }],
      });
      expect(visibleWorkDone()).toEqual([long]);
    });

    it("should have no accessibility violations with the search active", async () => {
      const { container } = await renderPage(searchVehicle());
      await typeSearch("aceite");
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should have no accessibility violations without results", async () => {
      const { container } = await renderPage(searchVehicle());
      await typeSearch("correa");
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("year filter in the server (US4 de v4)", () => {
    const service = (id: number, date: string, workDone: string): Vehicle["records"][number] => ({
      id,
      date,
      km: id * 1000,
      workDone,
      costCents: null,
    });

    const yearsVehicle = (): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      currentMileage: null,
      records: [
        service(1, "2024-05-10", "Cambio de aceite"),
        service(2, "2026-01-10", "Rotación de cubiertas"),
        service(3, "2026-03-15", "Cambio de aceite y filtro"),
      ],
    });

    const twelveServices = (): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      currentMileage: null,
      records: [
        service(1, "2026-02-01", "Cambio de aceite"),
        service(2, "2026-05-01", "Aceite y filtro"),
        ...Array.from({ length: 10 }, (_, index) =>
          service(index + 3, `2025-0${(index % 9) + 1}-15`, "Rotación de cubiertas")
        ),
      ],
    });

    const visibleDates = (): string[] =>
      within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((item) => item.querySelector(".service-record-item__date")?.textContent ?? "");

    it("should offer only the years with services (RN14, CA25)", async () => {
      await renderPage(yearsVehicle());
      const options = Array.from(
        screen.getByRole("combobox", { name: "Año" }).querySelectorAll("option")
      ).map((option) => option.textContent);
      expect(options).toEqual(["Todos los años", "2026", "2024"]);
    });

    it("should show only the services of 2026, in order", async () => {
      await renderPage(yearsVehicle());
      await chooseYear("2026");
      expect(visibleDates()).toEqual(["15/03/2026", "10/01/2026"]);
      expect(screen.getByText("Mostrando 2 de 3 services")).toBeInTheDocument();
    });

    it("should combine the search with the year (CA26)", async () => {
      await renderPage({
        ...yearsVehicle(),
        records: [...yearsVehicle().records, service(4, "2025-07-01", "Cambio de aceite 2025")],
      });
      await typeSearch("aceite");
      await chooseYear("2025");
      expect(visibleDates()).toEqual(["01/07/2025"]);
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 1,
        query: "aceite",
        year: 2025,
      });
    });

    it("should count over all the services, also after adding one that does not match (CL5)", async () => {
      jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0), advanceTimers: true });
      await renderPage(twelveServices());
      await typeSearch("aceite");
      await chooseYear("2026");
      expect(screen.getByText("Mostrando 2 de 12 services")).toBeInTheDocument();
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.click(screen.getByRole("button", { name: "Agregar service" }));
      await screen.findByRole("dialog", { name: "Agregar service" });
      await user.type(screen.getByLabelText("Kilometraje"), "50000");
      await user.type(screen.getByLabelText("Qué se hizo"), "Cambio de pastillas");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByText("Mostrando 2 de 13 services")).toBeInTheDocument();
      jest.useRealTimers();
    });

    it("should say Mostrando 1 de 1 service with a single service and its year (CL15)", async () => {
      await renderPage({
        id: 42,
        plate: "AB 123 CD",
        currentMileage: null,
        records: [service(1, "2026-03-15", "Cambio de aceite")],
      });
      await chooseYear("2026");
      expect(screen.getByText("Mostrando 1 de 1 service")).toBeInTheDocument();
    });

    it("should go back to Todos los años after deleting the only service of the year (CL3, CL10)", async () => {
      await renderPage(yearsVehicle());
      await chooseYear("2024");
      await confirmDeleteRecord("1.000 km");
      expect(await screen.findByText("Service eliminado.")).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("");
      expect(visibleDates()).toHaveLength(2);
    });

    it("should go back to Todos los años after moving the only service of the year to another year (CL3, CL10)", async () => {
      await renderPage(yearsVehicle());
      await chooseYear("2024");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: /^Editar service del / }));
      await screen.findByRole("dialog", { name: "Editar service" });
      const date = screen.getByLabelText("Fecha");
      await user.clear(date);
      await user.type(date, "10/05/2025");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByText("Service actualizado.")).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("");
      expect(visibleDates()).toHaveLength(3);
    });

    it("should clear the year too with Limpiar filtros", async () => {
      await renderPage(yearsVehicle());
      await chooseYear("2026");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
      await waitForRecords();
      expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("");
      expect(visibleDates()).toHaveLength(3);
    });

    it("should build the logbook with every service while filtering (CA28)", async () => {
      await renderPage(yearsVehicle());
      jest.mocked(LogbookPdfService.renderLogbookPdf).mockResolvedValue(new Uint8Array([1]));
      await typeSearch("aceite");
      await chooseYear("2026");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      await waitFor(() => {
        expect(DownloadService.downloadFile).toHaveBeenCalledTimes(1);
      });
      const content = jest.mocked(LogbookPdfService.renderLogbookPdf).mock.calls[0]?.[0];
      expect(content?.pages).toHaveLength(3);
    });

    it("should start with the search and the year empty after leaving and entering again (CA29)", async () => {
      await renderPage(yearsVehicle());
      await typeSearch("aceite");
      await chooseYear("2026");
      const user = userEvent.setup();
      await user.click(screen.getByRole("link", { name: "Mis vehículos" }));
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
      await user.click(await screen.findByRole("link", { name: /^AB 123 CD/ }));
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      expect(screen.getByRole("searchbox")).toHaveValue("");
      expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("");
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 1,
        query: "",
        year: null,
      });
    });
  });

  describe("last service (US5, RN12)", () => {
    const lastRecordText = (): string | null =>
      document.querySelector(".vehicle-page__last")?.textContent ?? null;

    it("should show the last service of the vehicle below the count, with the most km on the same day (CL7)", async () => {
      await renderPage();
      expect(screen.getByText("Último: 15/03/2026 · 45.200 km")).toBeInTheDocument();
      expectInOrder([
        screen.getByText("3 services"),
        screen.getByText("Último: 15/03/2026 · 45.200 km"),
        screen.getByRole("button", { name: "Agregar service" }),
      ]);
    });

    it("should not show it without services", async () => {
      await renderPage(createMockEmptyVehicle());
      expect(screen.queryByText(/Último/)).not.toBeInTheDocument();
    });

    it("should change after adding a more recent service (CL6)", async () => {
      jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0), advanceTimers: true });
      await renderPage();
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.click(screen.getByRole("button", { name: "Agregar service" }));
      await screen.findByRole("dialog", { name: "Agregar service" });
      await user.type(screen.getByLabelText("Kilometraje"), "50000");
      await user.type(screen.getByLabelText("Qué se hizo"), "Cambio de pastillas");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByText("Service guardado.")).toBeInTheDocument();
      expect(lastRecordText()).toBe("Último: 28/11/2026 · 50.000 km");
      jest.useRealTimers();
    });

    it("should change after deleting the last service (CL6)", async () => {
      await renderPage();
      await confirmDeleteRecord("45.200 km");
      expect(await screen.findByText("Service eliminado.")).toBeInTheDocument();
      expect(lastRecordText()).toBe("Último: 15/03/2026 · 45.000 km");
    });

    it("should change after editing its date to an older one (CL6)", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(
        within(getItemByKm("45.200 km")).getByRole("button", { name: /^Editar service del / })
      );
      await screen.findByRole("dialog", { name: "Editar service" });
      const date = screen.getByLabelText("Fecha");
      await user.clear(date);
      await user.type(date, "01/01/2020");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByText("Service actualizado.")).toBeInTheDocument();
      expect(lastRecordText()).toBe("Último: 15/03/2026 · 45.000 km");
    });

    it("should disappear after deleting the only service (CL6)", async () => {
      await renderPage({
        id: 42,
        plate: "AB 123 CD",
        currentMileage: null,
        records: [
          { id: 1, date: "2026-03-15", km: 45000, workDone: "Cambio de aceite", costCents: null },
        ],
      });
      await confirmDeleteRecord("45.000 km");
      expect(await screen.findByText("Service eliminado.")).toBeInTheDocument();
      expect(screen.queryByText(/Último/)).not.toBeInTheDocument();
    });

    it("should not change with the search nor the year (CL17)", async () => {
      await renderPage();
      await typeSearch("correa");
      await chooseYear("2026");
      expect(lastRecordText()).toBe("Último: 15/03/2026 · 45.200 km");
    });
  });

  describe("pages of services (US1)", () => {
    const vehicle37 = (): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      currentMileage: null,
      records: createMockRecords37(),
    });

    const busyYearVehicle = (): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      currentMileage: null,
      records: [
        ...Array.from({ length: 22 }, (_, index) => ({
          id: index + 1,
          date: `2019-${String((index % 12) + 1).padStart(2, "0")}-${String(index + 1).padStart(2, "0")}`,
          km: (index + 1) * 1000,
          workDone: `Cambio de aceite ${index + 1}`,
          costCents: null,
        })),
        { id: 23, date: "2020-01-01", km: 99000, workDone: "Rotación", costCents: null },
      ],
    });

    const withServices = (count: number): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      currentMileage: null,
      records: createMockRecords37().slice(0, count),
    });

    const visibleIds = (): number[] =>
      within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((item) => Number(item.querySelector('[id$="-edit"]')?.id.split("-")[2]));

    const next = (): HTMLElement => screen.getByRole("button", { name: "Página siguiente" });

    const previous = (): HTMLElement => screen.getByRole("button", { name: "Página anterior" });

    const goNext = async (): Promise<void> => {
      const user = userEvent.setup();
      await user.click(next());
      await waitForRecords();
    };

    const pendingPage = (): ReturnType<typeof deferred<ApiResult<VehicleRecordsPage>>> => {
      const pending = deferred<ApiResult<VehicleRecordsPage>>();
      mockedService.searchRecords.mockReturnValueOnce(pending.promise);
      return pending;
    };

    it("should show 10 services, Página 1 de 4 and Siguiente without Anterior with 37 services (CA5)", async () => {
      await renderPage(vehicle37());
      expect(visibleIds()).toEqual([37, 36, 35, 34, 33, 32, 31, 30, 29, 28]);
      expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
      expect(next()).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Página anterior" })).not.toBeInTheDocument();
    });

    it("should show Anterior without Siguiente on the last page, with its 7 services", async () => {
      await renderPage(vehicle37());
      await goNext();
      await goNext();
      await goNext();
      expect(visibleIds()).toEqual([7, 6, 5, 4, 3, 2, 1]);
      expect(screen.getByText("Página 4 de 4")).toBeInTheDocument();
      expect(previous()).toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Página siguiente" })).not.toBeInTheDocument();
    });

    it("should go back with Anterior", async () => {
      await renderPage(vehicle37());
      await goNext();
      const user = userEvent.setup();
      await user.click(previous());
      await waitForRecords();
      expect(visibleIds()[0]).toBe(37);
      expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 1,
        query: "",
        year: null,
      });
    });

    it("should show the services in the order they arrive, without sorting them", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      serveVehicles([vehicle37()]);
      const records = createMockRecords37();
      mockedService.searchRecords.mockResolvedValueOnce(
        apiOk(createMockRecordsPage([records[4]!, records[20]!, records[1]!]))
      );
      renderAt(["/vehicles", "/vehicles/42"]);
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      expect(visibleIds()).toEqual([5, 21, 2]);
    });

    it("should ask for the next page with the search and the year that are shown", async () => {
      await renderPage(busyYearVehicle());
      await typeSearch("aceite");
      await chooseYear("2019");
      expect(screen.getByText("Página 1 de 3")).toBeInTheDocument();
      await goNext();
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 2,
        query: "aceite",
        year: 2019,
      });
      expect(screen.getByText("Página 2 de 3")).toBeInTheDocument();
    });

    it("should keep everything but the list while the page arrives, and ignore a second tap (CA16, CA17, RN7)", async () => {
      await renderPage(busyYearVehicle());
      await typeSearch("aceite");
      await chooseYear("2019");
      await goNext();
      const calls = mockedService.searchRecords.mock.calls.length;
      const pending = pendingPage();
      const user = userEvent.setup();
      await user.click(next());
      expect(within(getContent()).getByRole("status")).toHaveTextContent("Cargando…");
      expect(within(getContent()).queryByRole("list")).not.toBeInTheDocument();
      expect(getContent()).toHaveAttribute("aria-busy", "true");
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(screen.getByText("23 services")).toBeInTheDocument();
      expect(screen.getByText("Último: 01/01/2020 · 99.000 km")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Agregar service" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Actualizar kilometraje" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Descargar libreta" })).toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Más acciones para AB 123 CD" })
      ).toBeInTheDocument();
      expect(screen.getByRole("searchbox")).toHaveValue("aceite");
      expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("2019");
      expect(screen.getByText("Mostrando 22 de 23 services")).toBeInTheDocument();
      expect(screen.getByText("Página 2 de 3")).toBeInTheDocument();
      expect(previous()).toHaveAttribute("aria-disabled", "true");
      expect(next()).toHaveAttribute("aria-disabled", "true");
      await user.click(next());
      await user.click(previous());
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(calls + 1);
      await act(async () => {
        pending.resolve(
          apiOk(pageFrom(busyYearVehicle(), { page: 3, query: "aceite", year: 2019 }))
        );
        await pending.promise;
      });
      expect(screen.getByText("Página 3 de 3")).toBeInTheDocument();
      expect(visibleIds()).toEqual([13, 1]);
      expect(getContent()).not.toHaveAttribute("aria-busy");
    });

    it("should move the focus to the list when Siguiente is pressed (CA19)", async () => {
      await renderPage(vehicle37());
      const user = userEvent.setup();
      await user.click(next());
      expect(getContent()).toHaveFocus();
      await waitForRecords();
      expect(getContent()).toHaveFocus();
    });

    it("should not show the paginator with 10 services (CA6, CL1)", async () => {
      await renderPage(withServices(10));
      expect(visibleIds()).toHaveLength(10);
      expect(screen.queryByText(/^Página/)).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Página siguiente" })).not.toBeInTheDocument();
    });

    it("should show Página 1 de 2 with 11 services and the page 2 with 1 (CA6)", async () => {
      await renderPage(withServices(11));
      expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
      await goNext();
      expect(visibleIds()).toEqual([1]);
      expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
    });

    it("should take the count, the last service and the delete text from every service, not from the page (CA12, FR-007)", async () => {
      await renderPage(vehicle37());
      await goNext();
      await goNext();
      await goNext();
      expect(visibleIds()).toHaveLength(7);
      expect(screen.getByText("37 services")).toBeInTheDocument();
      expect(screen.getByText("Último: 10/01/2024 · 185.000 km")).toBeInTheDocument();
      await openDeleteVehicle();
      expect(screen.getByRole("dialog")).toHaveAccessibleDescription(
        "También se borran sus 37 services. No se puede deshacer. Si querés una copia, descargá la libreta antes."
      );
    });

    it("should build the logbook with every service from page 2 and stay on page 2 (CA13, FR-008, RN4)", async () => {
      await renderPage(vehicle37());
      await goNext();
      const calls = mockedService.searchRecords.mock.calls.length;
      jest.mocked(LogbookPdfService.renderLogbookPdf).mockResolvedValue(new Uint8Array([1]));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      await waitFor(() => {
        expect(DownloadService.downloadFile).toHaveBeenCalledTimes(1);
      });
      expect(mockedService.getVehicle).toHaveBeenCalledWith(42);
      const content = jest.mocked(LogbookPdfService.renderLogbookPdf).mock.calls[0]?.[0];
      expect(content?.pages).toHaveLength(37);
      expect(screen.getByText("Página 2 de 4")).toBeInTheDocument();
      expect(visibleIds()[0]).toBe(27);
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(calls);
    });

    it("should write the page in the address without adding history (RN4, CL8)", async () => {
      await renderPage(vehicle37());
      await goNext();
      expect(currentPath()).toBe("/vehicles/42");
      expect(currentSearch()).toBe("?page=2");
      await goBack();
      expect(currentPath()).toBe("/vehicles");
    });

    it.each([
      ["the first page", 0],
      ["a middle page", 1],
      ["the last page", 3],
    ])("should have no accessibility violations on %s", async (_case, steps) => {
      const { container } = await renderPage(vehicle37());
      for (let step = 0; step < steps; step += 1) {
        await goNext();
      }
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should have no accessibility violations while the page arrives", async () => {
      const { container } = await renderPage(vehicle37());
      pendingPage();
      const user = userEvent.setup();
      await user.click(next());
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("search while typing (US2, research R10)", () => {
    const vehicle37 = (): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      currentMileage: null,
      records: createMockRecords37(),
    });

    const setup = (): ReturnType<typeof userEvent.setup> =>
      userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const pause = async (ms: number): Promise<void> => {
      await act(async () => {
        await jest.advanceTimersByTimeAsync(ms);
      });
    };

    const searchBox = (): HTMLElement =>
      screen.getByRole("searchbox", { name: "Buscar en los services" });

    const openSearch = async (): Promise<ReturnType<typeof userEvent.setup>> => {
      await renderPage(vehicle37());
      mockedService.searchRecords.mockClear();
      return setup();
    };

    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should ask only once, 300 ms after the last letter, keeping the focus and the scroll (CL15, RN7)", async () => {
      const user = await openSearch();
      const scroll = jest.spyOn(Element.prototype, "scrollIntoView");
      await user.type(searchBox(), "ace");
      await pause(200);
      await user.type(searchBox(), "ite");
      await pause(299);
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
      await pause(1);
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
        page: 1,
        query: "aceite",
        year: null,
      });
      expect(searchBox()).toHaveFocus();
      expect(scroll).not.toHaveBeenCalled();
    });

    it("should not ask again with an extra space nor when it comes back to the same words within the pause", async () => {
      const user = await openSearch();
      await user.type(searchBox(), "aceite");
      await pause(300);
      await user.type(searchBox(), " ");
      await pause(300);
      await user.type(searchBox(), "x");
      await pause(100);
      await user.type(searchBox(), "{Backspace}");
      await pause(300);
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
    });

    it("should ask again for the same search after Limpiar filtros", async () => {
      const user = await openSearch();
      await user.type(searchBox(), "aceite");
      await pause(300);
      await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 1,
        query: "",
        year: null,
      });
      await user.type(searchBox(), "aceite");
      await pause(300);
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(3);
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 1,
        query: "aceite",
        year: null,
      });
    });

    it("should not ask twice for ace after choosing a year and adding a space", async () => {
      const user = await openSearch();
      await user.type(searchBox(), "ace");
      await user.selectOptions(screen.getByRole("combobox", { name: "Año" }), "2019");
      await user.type(searchBox(), " ");
      await pause(300);
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
        page: 1,
        query: "ace",
        year: 2019,
      });
    });

    it("should ask for an empty search after clearing it while ace has not arrived, and discard ace", async () => {
      const user = await openSearch();
      const pending = deferred<ApiResult<VehicleRecordsPage>>();
      mockedService.searchRecords.mockReturnValueOnce(pending.promise);
      await user.type(searchBox(), "ace");
      await pause(300);
      await user.clear(searchBox());
      await pause(300);
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 1,
        query: "",
        year: null,
      });
      await act(async () => {
        pending.resolve(apiOk(pageFrom(vehicle37(), { page: 1, query: "ace", year: null })));
        await pending.promise;
      });
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(10);
      expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
      expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
    });

    it("should ask right away for page 1 with the text and the year as a number, cancelling the pause", async () => {
      const user = await openSearch();
      await user.type(searchBox(), "aceite");
      await user.selectOptions(screen.getByRole("combobox", { name: "Año" }), "2019");
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
        page: 1,
        query: "aceite",
        year: 2019,
      });
      await pause(300);
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
    });

    it("should ask right away without search nor year with Limpiar filtros, cancel the pause and focus the search", async () => {
      const user = await openSearch();
      await user.selectOptions(screen.getByRole("combobox", { name: "Año" }), "2019");
      await pause(0);
      await user.type(searchBox(), "x");
      await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 1,
        query: "",
        year: null,
      });
      await pause(300);
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(2);
      expect(searchBox()).toHaveFocus();
      expect(searchBox()).toHaveValue("");
      expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("");
    });

    it("should ask for page 1 when searching from page 3 (CA8)", async () => {
      const user = await openSearch();
      await user.click(screen.getByRole("button", { name: "Página siguiente" }));
      await pause(0);
      await user.click(screen.getByRole("button", { name: "Página siguiente" }));
      await pause(0);
      expect(screen.getByText("Página 3 de 4")).toBeInTheDocument();
      await user.type(searchBox(), "aceite");
      await pause(300);
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 1,
        query: "aceite",
        year: null,
      });
      expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
    });

    it("should show Mostrando 15 de 37 services and Página 1 de 2, and no paginator when the results fit (CA7, CL2)", async () => {
      const user = await openSearch();
      await user.type(searchBox(), "aceite");
      await pause(300);
      expect(screen.getByText("Mostrando 15 de 37 services")).toHaveAttribute("role", "status");
      expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
      await user.type(searchBox(), " 1");
      await pause(300);
      expect(screen.getByText("Mostrando 7 de 37 services")).toBeInTheDocument();
      expect(screen.queryByText(/^Página/)).not.toBeInTheDocument();
    });

    it("should offer the years of every service, also those of the last page (escenario 4)", async () => {
      await openSearch();
      const options = Array.from(
        screen.getByRole("combobox", { name: "Año" }).querySelectorAll("option")
      ).map((option) => option.value);
      expect(options).toEqual([
        "",
        "2024",
        "2023",
        "2022",
        "2021",
        "2020",
        "2019",
        "2018",
        "2017",
        "2016",
        "2015",
      ]);
    });

    it("should show Todos los años when the year asked for comes back as null (CL10, CL16)", async () => {
      const user = await openSearch();
      mockedService.searchRecords.mockResolvedValueOnce(
        apiOk(pageFrom(vehicle37(), { page: 1, query: "", year: null }))
      );
      await user.selectOptions(screen.getByRole("combobox", { name: "Año" }), "2019");
      await pause(0);
      expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("");
      expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
    });

    it("should show Sin resultados with Limpiar filtros when nothing matches", async () => {
      const user = await openSearch();
      await user.selectOptions(screen.getByRole("combobox", { name: "Año" }), "2019");
      await user.type(searchBox(), "correa");
      await pause(300);
      expect(
        screen.getByRole("heading", { level: 2, name: "No hay services que coincidan." })
      ).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Limpiar filtros" })).toHaveAttribute(
        "id",
        "no-results-clear-filters"
      );
      expect(screen.queryByText(/^Página/)).not.toBeInTheDocument();
      for (const name of [
        "Agregar service",
        "Actualizar kilometraje",
        "Descargar libreta",
        "Más acciones para AB 123 CD",
      ]) {
        expect(screen.getByRole("button", { name })).toBeInTheDocument();
      }
    });

    it("should show gray cards in the list and keep the filter and the count while the results arrive", async () => {
      const user = await openSearch();
      await user.selectOptions(screen.getByRole("combobox", { name: "Año" }), "2019");
      await pause(0);
      expect(screen.getByText("Mostrando 4 de 37 services")).toBeInTheDocument();
      mockedService.searchRecords.mockReturnValueOnce(
        deferred<ApiResult<VehicleRecordsPage>>().promise
      );
      await user.type(searchBox(), "aceite");
      await pause(300);
      expect(within(getContent()).getByRole("status")).toHaveTextContent("Cargando…");
      expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("2019");
      expect(screen.getByText("Mostrando 4 de 37 services")).toBeInTheDocument();
      expect(searchBox()).toHaveValue("aceite");
    });

    it("should not ask anything when the screen goes away with a pause pending", async () => {
      const user = await openSearch();
      await user.type(searchBox(), "aceite");
      await user.click(screen.getByRole("link", { name: "Mis vehículos" }));
      await pause(300);
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
    });

    it("should have no accessibility violations with results", async () => {
      jest.useRealTimers();
      const { container } = await renderPage(vehicle37());
      await typeSearch("aceite");
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("changes on a page (US4)", () => {
    const vehicleWith = (count: number): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      currentMileage: null,
      records: createMockRecords37().slice(0, count),
    });

    const visibleIds = (): number[] =>
      within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((item) => Number(item.querySelector('[id$="-edit"]')?.id.split("-")[2]));

    const goToPage = async (page: number): Promise<void> => {
      const user = userEvent.setup();
      for (let current = 1; current < page; current += 1) {
        await user.click(screen.getByRole("button", { name: "Página siguiente" }));
        await waitForRecords();
      }
      expect(screen.getByText(new RegExp(`^Página ${page} de`))).toBeInTheDocument();
    };

    const holdNextPage = (): (() => Promise<void>) => {
      const serve = mockedService.searchRecords.getMockImplementation();
      const gate = deferred<undefined>();
      mockedService.searchRecords.mockImplementationOnce(async (vehicleId, view) => {
        await gate.promise;
        return serve!(vehicleId, view);
      });
      return async (): Promise<void> => {
        await act(async () => {
          gate.resolve(undefined);
          await gate.promise;
        });
      };
    };

    const editRecord = async (id: number, change: Record<string, string>): Promise<void> => {
      const user = userEvent.setup();
      await user.click(document.getElementById(`service-record-${id}-edit`)!);
      await screen.findByRole("dialog", { name: "Editar service" });
      for (const [label, value] of Object.entries(change)) {
        const field = screen.getByLabelText(label);
        await user.clear(field);
        await user.type(field, value);
      }
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    };

    const deleteRecordWithId = async (id: number): Promise<void> => {
      const user = userEvent.setup();
      await user.click(document.getElementById(`service-record-${id}-delete`)!);
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
    };

    it("should show a service added with the date of today first on page 1, with Service guardado. (escenario 1)", async () => {
      await renderPage(vehicleWith(37));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar service" }));
      await screen.findByRole("dialog", { name: "Agregar service" });
      await user.type(screen.getByLabelText("Kilometraje"), "190000");
      await user.type(screen.getByLabelText("Qué se hizo"), "Cambio de pastillas");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(await screen.findByText("Service guardado.")).toBeInTheDocument();
      expect(visibleIds()[0]).toBe(38);
      expect(visibleIds()).toHaveLength(10);
      expect(screen.getByText("38 services")).toBeInTheDocument();
      expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
    });

    it("should stay on page 3 with the service changed in its place and the focus on its Editar (escenario 3, CA9)", async () => {
      await renderPage(vehicleWith(37));
      await goToPage(3);
      expect(visibleIds()).toEqual([17, 16, 15, 14, 13, 12, 11, 10, 9, 8]);
      await editRecord(12, { "Qué se hizo": "Service 12 con filtro" });
      expect(await screen.findByText("Service actualizado.")).toBeInTheDocument();
      expect(screen.getByText("Página 3 de 4")).toBeInTheDocument();
      expect(visibleIds()).toEqual([17, 16, 15, 14, 13, 12, 11, 10, 9, 8]);
      expect(screen.getByText("Service 12 con filtro")).toBeInTheDocument();
      expect(document.getElementById("service-record-12-edit")).toHaveFocus();
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 3,
        query: "",
        year: null,
      });
    });

    it("should say Eliminando… without gray cards until the page arrives, then show the new page with Service eliminado. (escenarios 5 y 9)", async () => {
      await renderPage(vehicleWith(37));
      await goToPage(2);
      expect(visibleIds()).toEqual([27, 26, 25, 24, 23, 22, 21, 20, 19, 18]);
      const release = holdNextPage();
      await deleteRecordWithId(20);
      await waitFor(() => {
        expect(mockedService.deleteRecord).toHaveBeenCalledWith(42, 20);
      });
      expect(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminando…" })
      ).toHaveAttribute("aria-disabled", "true");
      expect(getContent().querySelector(".skeleton-list")).toBeNull();
      expect(getContent()).not.toHaveAttribute("aria-busy");
      expect(visibleIds()).toContain(20);
      await release();
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(await screen.findByText("Service eliminado.")).toBeInTheDocument();
      expect(visibleIds()).toEqual([27, 26, 25, 24, 23, 22, 21, 19, 18, 17]);
      expect(screen.getByText("Página 2 de 4")).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toHaveFocus();
    });

    it("should show the previous page after deleting the only service of the last page (escenario 6, RN6)", async () => {
      await renderPage(vehicleWith(31));
      await goToPage(4);
      expect(visibleIds()).toEqual([1]);
      await deleteRecordWithId(1);
      expect(await screen.findByText("Service eliminado.")).toBeInTheDocument();
      expect(screen.getByText("Página 3 de 3")).toBeInTheDocument();
      expect(visibleIds()).toEqual([11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
      expect(screen.getByText("30 services")).toBeInTheDocument();
    });

    it("should take the paginator away after deleting one of 11 services (escenario 7, CL3)", async () => {
      await renderPage(vehicleWith(11));
      expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
      await deleteRecordWithId(11);
      expect(await screen.findByText("Service eliminado.")).toBeInTheDocument();
      expect(visibleIds()).toHaveLength(10);
      expect(screen.queryByText(/^Página/)).not.toBeInTheDocument();
    });

    it("should stop showing a service whose new date takes it to another page, and focus the h1 (escenario 4, CL7)", async () => {
      await renderPage(vehicleWith(37));
      await editRecord(30, { Fecha: "01/01/2015" });
      expect(await screen.findByText("Service actualizado.")).toBeInTheDocument();
      expect(visibleIds()).toEqual([37, 36, 35, 34, 33, 32, 31, 29, 28, 27]);
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toHaveFocus();
    });

    it("should show page 1 of the results after the only service of page 2 stops saying aceite (escenario 8)", async () => {
      await renderPage(vehicleWith(26));
      await typeSearch("aceite");
      expect(screen.getByText("Mostrando 11 de 26 services")).toBeInTheDocument();
      await goToPage(2);
      expect(visibleIds()).toEqual([1]);
      await editRecord(1, { "Qué se hizo": "Service 1" });
      expect(await screen.findByText("Service actualizado.")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 2,
        query: "aceite",
        year: null,
      });
      expect(screen.getByText("Mostrando 10 de 26 services")).toBeInTheDocument();
      expect(visibleIds()).toHaveLength(10);
      expect(screen.queryByText(/^Página/)).not.toBeInTheDocument();
      expect(screen.getByRole("searchbox")).toHaveValue("aceite");
    });
  });

  describe("bad connection and another device (US5)", () => {
    const vehicle37 = (): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      currentMileage: null,
      records: createMockRecords37(),
    });

    const visibleIds = (): number[] =>
      within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((item) => Number(item.querySelector('[id$="-edit"]')?.id.split("-")[2]));

    const next = (): HTMLElement => screen.getByRole("button", { name: "Página siguiente" });

    const goNext = async (): Promise<void> => {
      const user = userEvent.setup();
      await user.click(next());
      await waitForRecords();
    };

    const expectDeletedElsewhere = async (): Promise<void> => {
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(screen.getByRole("alert")).toHaveTextContent(vehicleDeletedElsewhere);
      expect(currentPath()).toBe("/vehicles");
    };

    it("should show No se pudo cargar. in the list when Siguiente fails, and Reintentar asks again for that page (escenario 2, CL6)", async () => {
      const { container } = await renderPage(vehicle37());
      await goNext();
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      const user = userEvent.setup();
      await user.click(next());
      const retry = await screen.findByRole("button", { name: "Reintentar" });
      expect(getContent()).toContainElement(retry);
      expect(retry).toHaveAttribute("id", "records-retry");
      expect(retry).toHaveClass("action--secondary");
      expect(
        within(getContent()).getByRole("heading", { level: 2, name: "No se pudo cargar." })
      ).toBeInTheDocument();
      expect(getContent().querySelector("svg.lucide-wifi-off")).toHaveClass("icon--state");
      expectNoIcon(retry, screen.getByText("Página 2 de 4"));
      expect(within(getContent()).getByText("Revisá tu conexión.")).toBeInTheDocument();
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      expect(screen.getByText("Página 2 de 4")).toBeInTheDocument();
      expect(next()).not.toHaveAttribute("aria-disabled");
      expect(screen.getByRole("button", { name: "Página anterior" })).not.toHaveAttribute(
        "aria-disabled"
      );
      expect(screen.getByText("37 services")).toBeInTheDocument();
      for (const name of [
        "Agregar service",
        "Actualizar kilometraje",
        "Descargar libreta",
        "Más acciones para AB 123 CD",
      ]) {
        expect(screen.getByRole("button", { name })).toBeInTheDocument();
      }
      expect(await axe(container)).toHaveNoViolations();
      await user.click(retry);
      expect(getContent()).toHaveFocus();
      await waitForRecords();
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 3,
        query: "",
        year: null,
      });
      expect(screen.getByText("Página 3 de 4")).toBeInTheDocument();
      expect(visibleIds()[0]).toBe(17);
    });

    it("should answer again to Siguiente after a page that did not arrive", async () => {
      await renderPage(vehicle37());
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      const user = userEvent.setup();
      await user.click(next());
      await screen.findByRole("button", { name: "Reintentar" });
      await user.click(next());
      await waitForRecords();
      expect(screen.getByText("Página 2 de 4")).toBeInTheDocument();
    });

    it("should show Reintentar again when retrying fails", async () => {
      await renderPage(vehicle37());
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
      const user = userEvent.setup();
      await user.click(next());
      await user.click(await screen.findByRole("button", { name: "Reintentar" }));
      expect(await screen.findByRole("button", { name: "Reintentar" })).toBeInTheDocument();
      expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
    });

    it.each([
      [
        "changing the page",
        async (): Promise<void> => {
          const user = userEvent.setup();
          await user.click(next());
        },
      ],
      [
        "searching",
        async (): Promise<void> => {
          const user = userEvent.setup();
          await user.type(screen.getByRole("searchbox"), "aceite");
        },
      ],
      [
        "choosing a year",
        async (): Promise<void> => {
          const user = userEvent.setup();
          await user.selectOptions(screen.getByRole("combobox", { name: "Año" }), "2019");
        },
      ],
      [
        "retrying",
        async (): Promise<void> => {
          mockedService.searchRecords.mockResolvedValueOnce(apiNetworkError());
          const user = userEvent.setup();
          await user.click(next());
          const retry = await screen.findByRole("button", { name: "Reintentar" });
          mockedService.searchRecords.mockResolvedValueOnce(
            apiHttpError(404, { code: "vehicleNotFound" })
          );
          await user.click(retry);
        },
      ],
    ])(
      "should go to Mis vehículos with vehicleDeletedElsewhere when %s finds the vehicle deleted (escenario 6, CL9)",
      async (action, perform) => {
        await renderPage(vehicle37());
        const notFound = apiHttpError<never>(404, { code: "vehicleNotFound" });
        if (action !== "retrying") mockedService.searchRecords.mockResolvedValue(notFound);
        await perform();
        await expectDeletedElsewhere();
      }
    );

    it("should take the fixed message away with Siguiente (CL14)", async () => {
      await renderPage(vehicle37());
      const remove = mockedService.deleteRecord.getMockImplementation();
      mockedService.updateRecord.mockImplementationOnce(async (vehicleId, id) => {
        await remove!(vehicleId, id);
        return apiHttpError(404, { code: "serviceNotFound" });
      });
      const user = userEvent.setup();
      await user.click(document.getElementById("service-record-37-edit")!);
      await screen.findByRole("dialog", { name: "Editar service" });
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByRole("alert")).toHaveTextContent(serviceDeletedElsewhere);
      await user.click(next());
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      await waitForRecords();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    it("should update the count, the last service, the years, the counter and the page together (escenario 3, CL16)", async () => {
      const vehicles = serveVehicles([vehicle37()]);
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      renderAt(["/vehicles", "/vehicles/42"]);
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      await typeSearch("e");
      expect(screen.getByText("Mostrando 37 de 37 services")).toBeInTheDocument();
      await goNext();
      await goNext();
      expect(screen.getByText("Página 3 de 4")).toBeInTheDocument();
      const stored = vehicles.get(42)!;
      stored.records = stored.records.filter((record) => record.id <= 27);
      await goNext();
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 4,
        query: "e",
        year: null,
      });
      expect(screen.getByText("Página 3 de 3")).toBeInTheDocument();
      expect(screen.getByText("27 services")).toBeInTheDocument();
      expect(screen.getByText("Último: 10/07/2021 · 135.000 km")).toBeInTheDocument();
      expect(screen.getByText("Mostrando 27 de 27 services")).toBeInTheDocument();
      expect(visibleIds()).toEqual([7, 6, 5, 4, 3, 2, 1]);
      const options = Array.from(
        screen.getByRole("combobox", { name: "Año" }).querySelectorAll("option")
      ).map((option) => option.value);
      expect(options).toEqual(["", "2021", "2020", "2019", "2018", "2017", "2016", "2015"]);
    });
  });

  describe("page and year in the address (cambio del 2026-12-02, RN4)", () => {
    const vehicleWith = (count: number): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      currentMileage: null,
      records: createMockRecords37().slice(0, count),
    });

    const visibleIds = (): number[] =>
      within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((item) => Number(item.querySelector('[id$="-edit"]')?.id.split("-")[2]));

    const pageButton = (name: "Página anterior" | "Página siguiente"): HTMLElement =>
      screen.getByRole("button", { name });

    const goToPage = async (page: number): Promise<void> => {
      const user = userEvent.setup();
      for (let current = 1; current < page; current += 1) {
        await user.click(pageButton("Página siguiente"));
        await waitForRecords();
      }
      expect(screen.getByText(new RegExp(`^Página ${page} de`))).toBeInTheDocument();
    };

    it("should take the page out of the address when going back to page 1", async () => {
      await renderPage(vehicleWith(37));
      await goToPage(2);
      const user = userEvent.setup();
      await user.click(pageButton("Página anterior"));
      await waitForRecords();
      expect(currentSearch()).toBe("");
    });

    it("should open the page of the address with a single request (CA11)", async () => {
      await renderPage(vehicleWith(37), ["/vehicles", "/vehicles/42?page=3"]);
      await waitForRecords();
      expect(screen.getByText("Página 3 de 4")).toBeInTheDocument();
      expect(visibleIds()[0]).toBe(17);
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
        page: 3,
        query: "",
        year: null,
      });
      expect(currentSearch()).toBe("?page=3");
    });

    it("should open the year of the address", async () => {
      await renderPage(vehicleWith(37), ["/vehicles", "/vehicles/42?year=2019"]);
      await waitForRecords();
      expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("2019");
      expect(visibleIds()).toEqual([20, 19, 18, 17]);
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
        page: 1,
        query: "",
        year: 2019,
      });
      expect(currentSearch()).toBe("?year=2019");
    });

    it("should correct the address with the page the server shows (RN6)", async () => {
      await renderPage(vehicleWith(37), ["/vehicles", "/vehicles/42?page=9"]);
      await waitFor(() => {
        expect(currentSearch()).toBe("?page=4");
      });
      expect(screen.getByText("Página 4 de 4")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
    });

    it("should clean an address with a page or a year it does not understand", async () => {
      await renderPage(vehicleWith(37), ["/vehicles", "/vehicles/42?page=abc&year=hoy"]);
      await waitFor(() => {
        expect(currentSearch()).toBe("");
      });
      expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, {
        page: 1,
        query: "",
        year: null,
      });
    });

    it("should write the chosen year from page 1 and take it out with Limpiar filtros", async () => {
      await renderPage(vehicleWith(37));
      await goToPage(2);
      await chooseYear("2019");
      expect(currentSearch()).toBe("?year=2019");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
      await waitForRecords();
      expect(currentSearch()).toBe("");
    });

    it("should never write the search in the address, and keep only the year while searching (FR-015)", async () => {
      await renderPage(vehicleWith(37));
      await goToPage(3);
      await typeSearch("aceite");
      await waitFor(() => {
        expect(currentSearch()).toBe("");
      });
      await goToPage(2);
      expect(currentSearch()).toBe("");
      await chooseYear("2019");
      expect(currentSearch()).toBe("?year=2019");
      expect(`${currentPath() ?? ""}${currentSearch() ?? ""}`).not.toContain("aceite");
    });

    it("should keep the page in the address of a window and after closing it", async () => {
      await renderPage(vehicleWith(37));
      await goToPage(2);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar service" }));
      await screen.findByRole("dialog", { name: "Agregar service" });
      expect(currentPath()).toBe("/vehicles/42/services/new");
      expect(currentSearch()).toBe("?page=2");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(currentPath()).toBe("/vehicles/42");
      expect(currentSearch()).toBe("?page=2");
      expect(screen.getByText("Página 2 de 4")).toBeInTheDocument();
    });

    it("should keep the page in the address of the edit window and of Corregir patente", async () => {
      await renderPage(vehicleWith(37));
      await goToPage(2);
      const user = userEvent.setup();
      await user.click(document.getElementById("service-record-27-edit")!);
      await screen.findByRole("dialog", { name: "Editar service" });
      expect(currentPath()).toBe("/vehicles/42/services/27/edit");
      expect(currentSearch()).toBe("?page=2");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      await openEditPlate();
      expect(currentPath()).toBe("/vehicles/42/edit");
      expect(currentSearch()).toBe("?page=2");
    });

    it("should open the window of the address over its page without asking for the service (CL13)", async () => {
      await renderPage(vehicleWith(37), ["/vehicles", "/vehicles/42/services/17/edit?page=3"]);
      const window = await screen.findByRole("dialog", { name: "Editar service" });
      expect(within(window).getByLabelText("Qué se hizo")).toHaveValue("Service 17");
      expect(screen.getByText("Página 3 de 4")).toBeInTheDocument();
      expect(mockedService.getRecord).not.toHaveBeenCalled();
    });

    it("should show the page of an address that changes from outside, without the search", async () => {
      await renderPage(vehicleWith(37));
      await typeSearch("aceite");
      await act(async () => {
        await probeNavigate?.("/vehicles/42?page=3");
      });
      await waitForRecords();
      expect(screen.getByText("Página 3 de 4")).toBeInTheDocument();
      expect(visibleIds()[0]).toBe(17);
      expect(screen.getByRole("searchbox", { name: "Buscar en los services" })).toHaveValue("");
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 3,
        query: "",
        year: null,
      });
    });

    it("should correct the address after deleting the only service of the last page, without extra history (RN6)", async () => {
      await renderPage(vehicleWith(31));
      await goToPage(4);
      expect(currentSearch()).toBe("?page=4");
      const user = userEvent.setup();
      await user.click(document.getElementById("service-record-1-delete")!);
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
      expect(await screen.findByText("Service eliminado.")).toBeInTheDocument();
      await waitFor(() => {
        expect(currentSearch()).toBe("?page=3");
      });
      expect(screen.getByText("Página 3 de 3")).toBeInTheDocument();
      await goBack();
      expect(currentPath()).toBe("/vehicles");
    });
  });

  describe("back to Mis vehículos (FR-018, R9)", () => {
    it("should go to /vehicles when it came from Mis vehículos", async () => {
      await renderPage(createMockVehicle(), ["/vehicles", "/vehicles/42"]);
      const user = userEvent.setup();
      await user.click(screen.getByRole("link", { name: "Mis vehículos" }));
      expect(await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })).toHaveFocus();
      expect(currentPath()).toBe("/vehicles");
    });

    it("should go to /vehicles when it was opened directly, and back to the vehicle with Atrás", async () => {
      await renderPage(createMockVehicle(), ["/vehicles/42"]);
      const user = userEvent.setup();
      await user.click(screen.getByRole("link", { name: "Mis vehículos" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/vehicles");
      await goBack();
      expect(currentPath()).toBe("/vehicles/42");
      expect(
        await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
      ).toBeInTheDocument();
    });
  });
});
