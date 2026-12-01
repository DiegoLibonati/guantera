import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useLocation, useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps, NavigateFunction } from "react-router";
import type { ApiResult } from "@/types/api";
import type { Vehicle } from "@/types/app";

import { GuanteraRouter } from "@/router/GuanteraRouter";

import DownloadService from "@/services/downloadService";
import LogbookPdfService from "@/services/logbookPdfService";
import VehicleService from "@/services/vehicleService";

import { renderWithProvider } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockEmptyVehicle,
  createMockMe,
  createMockVehicle,
  deferred,
} from "@tests/__mocks__/vehicle.mock";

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
    <p hidden data-testid="location">
      {location.pathname}
    </p>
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
  entries: NonNullable<MemoryRouterProps["initialEntries"]> = ["/", "/vehiculos/42"]
): Promise<RenderResult> => {
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
  mockedService.getVehicle.mockResolvedValue(apiOk(vehicle));
  const result = renderAt(entries);
  await screen.findByRole("heading", { level: 1, name: vehicle.plate });
  return result;
};

const currentPath = (): string | null => screen.getByTestId("location").textContent;

const getMain = (): HTMLElement => screen.getByRole("main");

const getItemByKm = (km: string): HTMLElement => {
  const item = within(screen.getByRole("list"))
    .getAllByRole("listitem")
    .find((element) => element.querySelector('[id$="-km"]')?.textContent === km);
  if (!item) throw new Error("sin item");
  return item;
};

const openDeleteRecord = async (km: string): Promise<void> => {
  const user = userEvent.setup();
  await user.click(within(getItemByKm(km)).getByRole("button", { name: "Eliminar" }));
  await waitFor(() => {
    expect(probeState).toEqual({ confirm: true });
  });
};

const confirmDeleteRecord = async (km: string): Promise<void> => {
  await openDeleteRecord(km);
  const user = userEvent.setup();
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" }));
};

const openDeleteVehicle = async (): Promise<void> => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
  await waitFor(() => {
    expect(probeState).toEqual({ confirm: true });
  });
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
  mockedService.updateRecord.mockResolvedValue(apiHttpError(404, { code: "serviceNotFound" }));
  const user = userEvent.setup();
  await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Editar" }));
  await screen.findByRole("dialog", { name: "Editar service" });
  await user.click(screen.getByRole("button", { name: "Guardar" }));
  expect(await screen.findByRole("alert")).toHaveTextContent(serviceDeletedElsewhere);
};

beforeEach(() => {
  probeNavigate = null;
  probeState = null;
});

describe("VehiclePage", () => {
  describe("layout (FR-004)", () => {
    it("should follow the order of FR-004 from top to bottom", async () => {
      await renderPage();
      expectInOrder([
        screen.getByRole("link", { name: "Mis vehículos" }),
        screen.getByRole("heading", { level: 1, name: "AB 123 CD" }),
        screen.getByText("3 services"),
        screen.getByRole("button", { name: "Agregar service" }),
        screen.getByRole("button", { name: "Descargar libreta" }),
        screen.getByRole("list"),
        screen.getByRole("button", { name: "Corregir patente" }),
        screen.getByRole("button", { name: "Eliminar vehículo" }),
      ]);
    });

    it("should have ← Mis vehículos as a link to / with the arrow hidden from screen readers", async () => {
      await renderPage();
      const back = screen.getByRole("link", { name: "Mis vehículos" });
      expect(back).toHaveAttribute("href", "/");
      expect(back).toHaveClass("action", "action--text");
      expect(back).toHaveTextContent("←Mis vehículos");
      expect(within(back).getByText("←")).toHaveAttribute("aria-hidden", "true");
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
      expect(screen.getByRole("button", { name: "Descargar libreta" })).toHaveClass(
        "action--secondary"
      );
      expect(screen.getByRole("button", { name: "Corregir patente" })).toHaveClass("action--text");
      expect(screen.getByRole("button", { name: "Eliminar vehículo" })).toHaveClass(
        "action--dangerText"
      );
      expect(getMain().querySelectorAll(".action--primary")).toHaveLength(1);
    });

    it("should put the icons of Agregar service and Descargar libreta hidden from screen readers", async () => {
      await renderPage();
      for (const name of ["Agregar service", "Descargar libreta"]) {
        expect(screen.getByRole("button", { name }).querySelector("svg")).toHaveAttribute(
          "aria-hidden",
          "true"
        );
      }
    });

    it("should order the list from the most recent (RN6 de v1)", async () => {
      await renderPage();
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(items.map((item) => item.querySelector('[id$="-km"]')?.textContent)).toEqual([
        "45.200 km",
        "45.000 km",
        "30.000 km",
      ]);
    });

    it("should focus the plate heading on arrival", async () => {
      await renderPage();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toHaveFocus();
    });

    it("should not focus the heading when it opens with a window on top", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      mockedService.getVehicle.mockResolvedValue(apiOk(createMockVehicle()));
      renderAt(["/vehiculos/42/patente/corregir"]);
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
    it("should show the empty state with its Agregar service, without the buttons above", async () => {
      await renderPage(createMockEmptyVehicle());
      expect(
        screen.getByRole("heading", { level: 2, name: "Todavía no cargaste ningún service." })
      ).toBeInTheDocument();
      expect(screen.getByText("Cargá el primero con el ticket del taller.")).toBeInTheDocument();
      const add = screen.getAllByRole("button", { name: "Agregar service" });
      expect(add).toHaveLength(1);
      expect(add[0]).toHaveAttribute("id", "empty-add-record");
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
      expect(currentPath()).toBe("/vehiculos/42/services/nuevo");
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage(createMockEmptyVehicle());
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("windows (CA5)", () => {
    it.each([
      ["Agregar service", "/vehiculos/42/services/nuevo", "Agregar service"],
      ["Corregir patente", "/vehiculos/42/patente/corregir", "Corregir patente"],
    ])("should open %s at %s over the screen", async (button, path, title) => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: button }));
      expect(await screen.findByRole("dialog", { name: title })).toBeInTheDocument();
      expect(currentPath()).toBe(path);
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
    });

    it("should open Editar service at /vehiculos/42/services/1/editar", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.200 km")).getByRole("button", { name: "Editar" }));
      expect(await screen.findByRole("dialog", { name: "Editar service" })).toBeInTheDocument();
      expect(currentPath()).toBe("/vehiculos/42/services/1/editar");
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
      expect(mockedService.getVehicle).toHaveBeenCalledTimes(2);
      expect(mockedService.getVehicle).toHaveBeenLastCalledWith(42);
      const content = jest.mocked(LogbookPdfService.renderLogbookPdf).mock.calls[0]?.[0];
      expect(content?.pages).toHaveLength(4);
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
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
      expect(document.getElementById("download-status")).toBeNull();
      await user.click(button);
      expect(mockedService.getVehicle).toHaveBeenCalledTimes(2);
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
      expectInOrder([screen.getByRole("button", { name: "Descargar libreta" }), alert]);
      expectInOrder([alert, screen.getByRole("searchbox")]);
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
      expect(currentPath()).toBe("/");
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
      expect(currentPath()).toBe("/");
    });
  });

  describe("logbook of each vehicle (US4 de v3)", () => {
    const motorcycle: Vehicle = {
      id: 57,
      plate: "A 123 BCD",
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
      await renderPage(motorcycle, ["/", "/vehiculos/57"]);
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
      await renderPage({ id: 61, plate: "123 ABC", records: [] }, ["/", "/vehiculos/61"]);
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
      const opener = within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" });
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
      expect(currentPath()).toBe("/vehiculos/42");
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
      expect(currentPath()).toBe("/vehiculos/42");
      expect(mockedService.deleteRecord).not.toHaveBeenCalled();
    });

    it("should keep the record with Atrás and stay on the screen (CL28)", async () => {
      await renderPage();
      await openDeleteRecord("45.000 km");
      await goBack();
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(currentPath()).toBe("/vehiculos/42");
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(mockedService.deleteRecord).not.toHaveBeenCalled();
    });

    it("should show Eliminando… while waiting, then remove it with Service eliminado. and focus the h1", async () => {
      await renderPage();
      const pending = deferred<ApiResult<null>>();
      mockedService.deleteRecord.mockReturnValue(pending.promise);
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
      expect(currentPath()).toBe("/vehiculos/42");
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

    it("should keep everything with Cancelar and focus the opener", async () => {
      await renderPage();
      const opener = screen.getByRole("button", { name: "Eliminar vehículo" });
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
      expect(currentPath()).toBe("/");
      expect(await screen.findByText("Vehículo eliminado.")).toBeInTheDocument();
      expect(screen.queryByText(vehicleDeletedElsewhere)).not.toBeInTheDocument();
    });

    it("should not show the deleted vehicle nor the confirmation with Atrás after deleting it", async () => {
      await renderPage();
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      await confirmDeleteVehicle();
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
      await goBack();
      expect(currentPath()).toBe("/");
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
      expect(currentPath()).toBe("/");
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
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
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
      expect(currentPath()).toBe("/vehiculos/42");
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      await goBack();
      expect(currentPath()).toBe("/");
    });

    it("should not open any confirmation when it mounts over an entry with { confirm: true }", async () => {
      await renderPage(createMockVehicle(), [
        "/",
        { pathname: "/vehiculos/42", state: { confirm: true } },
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
      mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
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
      await user.click(within(getItemByKm("45.200 km")).getByRole("button", { name: "Editar" }));
      await screen.findByRole("dialog", { name: "Editar service" });
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.queryByText(serviceDeletedElsewhere)).not.toBeInTheDocument();
      expect(mockedService.getVehicle).toHaveBeenCalledTimes(1);
    });

    it("should have no accessibility violations with the message", async () => {
      const { container } = await renderPage();
      await showServiceDeletedElsewhere();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("search (US3, RN13, RN15)", () => {
    const searchVehicle = (): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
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

    const search = async (query: string): Promise<void> => {
      const user = userEvent.setup();
      const box = screen.getByRole("searchbox", { name: "Buscar en los services" });
      await user.clear(box);
      await user.type(box, query);
    };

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
        await search(query);
        expect(visibleWorkDone()).toEqual(["Cambio de aceite y filtro"]);
        expect(screen.getByText("Mostrando 1 de 2 services")).toHaveAttribute("role", "status");
      }
    );

    it("should show the state without results with Limpiar filtros and without the count (CA24, CL16)", async () => {
      await renderPage(searchVehicle());
      await search("correa");
      expect(
        screen.getByRole("heading", { level: 2, name: "No hay services que coincidan." })
      ).toBeInTheDocument();
      expect(screen.getByText("Probá con otra palabra o con otro año.")).toBeInTheDocument();
      expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
      const clear = screen.getAllByRole("button", { name: "Limpiar filtros" });
      expect(clear).toHaveLength(1);
      expect(clear[0]).toHaveClass("action--secondary");
    });

    it("should show everything again and focus the search with Limpiar filtros", async () => {
      await renderPage(searchVehicle());
      await search("correa");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
      expect(visibleWorkDone()).toHaveLength(2);
      const box = screen.getByRole("searchbox");
      expect(box).toHaveValue("");
      expect(box).toHaveFocus();
      expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
    });

    it("should clear from the count with Limpiar filtros", async () => {
      await renderPage(searchVehicle());
      await search("aceite");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
      expect(visibleWorkDone()).toHaveLength(2);
      expect(screen.getByRole("searchbox")).toHaveFocus();
    });

    it("should show everything without a count with only spaces (CL1)", async () => {
      await renderPage(searchVehicle());
      await search("   ");
      expect(visibleWorkDone()).toHaveLength(2);
      expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
    });

    it("should not show the search without services (CL2)", async () => {
      await renderPage(createMockEmptyVehicle());
      expect(screen.queryByRole("searchbox")).not.toBeInTheDocument();
    });

    it("should take out a service that no longer matches after editing it (CL4)", async () => {
      await renderPage(searchVehicle());
      mockedService.updateRecord.mockImplementation((_vehicleId, id, data) =>
        Promise.resolve(apiOk({ id, ...data }))
      );
      await search("aceite");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Editar" }));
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
      mockedService.addRecord.mockImplementation((_vehicleId, _requestId, data) =>
        Promise.resolve(apiOk({ id: 9, ...data }, 201))
      );
      await search("aceite");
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
      await search("aceite");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Corregir patente" }));
      await screen.findByRole("dialog", { name: "Corregir patente" });
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.getByRole("searchbox")).toHaveValue("aceite");
      expect(visibleWorkDone()).toEqual(["Cambio de aceite y filtro"]);
    });

    it("should start empty in another vehicle (CL27)", async () => {
      mockedService.getVehicle.mockImplementation((id) =>
        Promise.resolve(
          apiOk(id === 57 ? { ...searchVehicle(), id: 57, plate: "A 123 BCD" } : searchVehicle())
        )
      );
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      renderAt(["/", "/vehiculos/42"]);
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      await search("aceite");
      await act(async () => {
        await probeNavigate?.("/vehiculos/57");
      });
      await screen.findByRole("heading", { level: 1, name: "A 123 BCD" });
      expect(screen.getByRole("searchbox")).toHaveValue("");
      expect(visibleWorkDone()).toHaveLength(2);
    });

    it("should show a work done of 500 characters in 20 lines complete (CL8)", async () => {
      const long = Array.from(
        { length: 20 },
        (_, index) => `${String(index + 1).padStart(2, "0")} ${"x".repeat(21)}`
      ).join("\n");
      await renderPage({
        id: 42,
        plate: "AB 123 CD",
        records: [{ id: 1, date: "2026-03-15", km: 45000, workDone: long, costCents: null }],
      });
      expect(visibleWorkDone()).toEqual([long]);
    });

    it("should have no accessibility violations with the search active", async () => {
      const { container } = await renderPage(searchVehicle());
      await search("aceite");
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should have no accessibility violations without results", async () => {
      const { container } = await renderPage(searchVehicle());
      await search("correa");
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("year filter (US4, RN14, RN15)", () => {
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
      records: [
        service(1, "2024-05-10", "Cambio de aceite"),
        service(2, "2026-01-10", "Rotación de cubiertas"),
        service(3, "2026-03-15", "Cambio de aceite y filtro"),
      ],
    });

    const twelveServices = (): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      records: [
        service(1, "2026-02-01", "Cambio de aceite"),
        service(2, "2026-05-01", "Aceite y filtro"),
        ...Array.from({ length: 10 }, (_, index) =>
          service(index + 3, `2025-0${(index % 9) + 1}-15`, "Rotación de cubiertas")
        ),
      ],
    });

    const chooseYear = async (year: string): Promise<void> => {
      const user = userEvent.setup();
      await user.selectOptions(screen.getByRole("combobox", { name: "Año" }), year);
    };

    const search = async (query: string): Promise<void> => {
      const user = userEvent.setup();
      await user.type(screen.getByRole("searchbox", { name: "Buscar en los services" }), query);
    };

    const visibleDates = (): string[] =>
      within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((item) => item.querySelector('[id$="-date"]')?.textContent ?? "");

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
      await search("aceite");
      await chooseYear("2025");
      expect(visibleDates()).toEqual(["01/07/2025"]);
    });

    it("should count over all the services, also after adding one that does not match (CL5)", async () => {
      jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0), advanceTimers: true });
      await renderPage(twelveServices());
      mockedService.addRecord.mockImplementation((_vehicleId, _requestId, data) =>
        Promise.resolve(apiOk({ id: 99, ...data }, 201))
      );
      await search("aceite");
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
        records: [service(1, "2026-03-15", "Cambio de aceite")],
      });
      await chooseYear("2026");
      expect(screen.getByText("Mostrando 1 de 1 service")).toBeInTheDocument();
    });

    it("should go back to Todos los años after deleting the only service of the year (CL3)", async () => {
      await renderPage(yearsVehicle());
      mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
      await chooseYear("2024");
      await confirmDeleteRecord("1.000 km");
      expect(await screen.findByText("Service eliminado.")).toBeInTheDocument();
      expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("");
      expect(visibleDates()).toHaveLength(2);
    });

    it("should go back to Todos los años after moving the only service of the year to another year (CL3)", async () => {
      await renderPage(yearsVehicle());
      mockedService.updateRecord.mockImplementation((_vehicleId, id, data) =>
        Promise.resolve(apiOk({ id, ...data }))
      );
      await chooseYear("2024");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Editar" }));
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
      expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("");
      expect(visibleDates()).toHaveLength(3);
    });

    it("should build the logbook with every service while filtering (CA28)", async () => {
      await renderPage(yearsVehicle());
      jest.mocked(LogbookPdfService.renderLogbookPdf).mockResolvedValue(new Uint8Array([1]));
      await search("aceite");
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
      await search("aceite");
      await chooseYear("2026");
      const user = userEvent.setup();
      await user.click(screen.getByRole("link", { name: "Mis vehículos" }));
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" });
      await user.click(await screen.findByRole("link", { name: /^AB 123 CD/ }));
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      expect(screen.getByRole("searchbox")).toHaveValue("");
      expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("");
    });
  });

  describe("last service (US5, RN12)", () => {
    const lastRecordText = (): string | null =>
      document.querySelector(".vehicle-page__last")?.textContent ?? null;

    it("should show the first service of the list below the count, with the most km on the same day (CL7)", async () => {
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
      mockedService.addRecord.mockImplementation((_vehicleId, _requestId, data) =>
        Promise.resolve(apiOk({ id: 9, ...data }, 201))
      );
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
      mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
      await confirmDeleteRecord("45.200 km");
      expect(await screen.findByText("Service eliminado.")).toBeInTheDocument();
      expect(lastRecordText()).toBe("Último: 15/03/2026 · 45.000 km");
    });

    it("should change after editing its date to an older one (CL6)", async () => {
      await renderPage();
      mockedService.updateRecord.mockImplementation((_vehicleId, id, data) =>
        Promise.resolve(apiOk({ id, ...data }))
      );
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.200 km")).getByRole("button", { name: "Editar" }));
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
        records: [
          { id: 1, date: "2026-03-15", km: 45000, workDone: "Cambio de aceite", costCents: null },
        ],
      });
      mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
      await confirmDeleteRecord("45.000 km");
      expect(await screen.findByText("Service eliminado.")).toBeInTheDocument();
      expect(screen.queryByText(/Último/)).not.toBeInTheDocument();
    });

    it("should not change with the search nor the year (CL17)", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.type(screen.getByRole("searchbox"), "correa");
      await user.selectOptions(screen.getByRole("combobox", { name: "Año" }), "2026");
      expect(lastRecordText()).toBe("Último: 15/03/2026 · 45.200 km");
    });
  });

  describe("back to Mis vehículos (FR-018, R9)", () => {
    it("should go to / when it came from Mis vehículos", async () => {
      await renderPage(createMockVehicle(), ["/", "/vehiculos/42"]);
      const user = userEvent.setup();
      await user.click(screen.getByRole("link", { name: "Mis vehículos" }));
      expect(await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })).toHaveFocus();
      expect(currentPath()).toBe("/");
    });

    it("should go to / when it was opened directly, and back to the vehicle with Atrás", async () => {
      await renderPage(createMockVehicle(), ["/vehiculos/42"]);
      const user = userEvent.setup();
      await user.click(screen.getByRole("link", { name: "Mis vehículos" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/");
      await goBack();
      expect(currentPath()).toBe("/vehiculos/42");
      expect(
        await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
      ).toBeInTheDocument();
    });
  });
});
