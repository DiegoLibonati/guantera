import { act, screen, waitFor, within } from "@testing-library/react";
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

let probeNavigate: NavigateFunction | null = null;

const LocationProbe = (): JSX.Element => {
  const location = useLocation();
  probeNavigate = useNavigate();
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

const getActionNames = (container: HTMLElement): (string | null)[] =>
  Array.from(container.querySelectorAll(".vehicle-page__actions button")).map(
    (button) => button.textContent
  );

const getItemByKm = (km: string): HTMLElement => {
  const item = within(screen.getByRole("list"))
    .getAllByRole("listitem")
    .find((element) => element.querySelector('[id$="-km"]')?.textContent === km);
  if (!item) throw new Error("sin item");
  return item;
};

const confirmDeleteRecord = async (km: string): Promise<void> => {
  const user = userEvent.setup();
  await user.click(within(getItemByKm(km)).getByRole("button", { name: "Eliminar" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" }));
};

describe("VehiclePage", () => {
  describe("with an empty vehicle", () => {
    it("should focus the plate heading on mount", async () => {
      await renderPage(createMockEmptyVehicle());
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toHaveFocus();
    });

    it("should not show the session bar (FR-009, escenario 8 de US2)", async () => {
      await renderPage(createMockEmptyVehicle());
      expect(screen.queryByText("Entraste como ana@mail.com")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Eliminar cuenta" })).not.toBeInTheDocument();
    });

    it("should show the empty list message and no list", async () => {
      await renderPage(createMockEmptyVehicle());
      expect(screen.getByText("Todavía no cargaste ningún service.").tagName).toBe("P");
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage(createMockEmptyVehicle());
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("navigation (CA5)", () => {
    it("should go to /vehiculos/42/services/nuevo with Cargar service", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Cargar service" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Cargar service" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/vehiculos/42/services/nuevo");
    });

    it("should go to /vehiculos/42/services/1/editar with Editar", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.200 km")).getByRole("button", { name: "Editar" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Editar service" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/vehiculos/42/services/1/editar");
    });

    it("should go to /vehiculos/42/patente/corregir with Corregir patente", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Corregir patente" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Corregir patente" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/vehiculos/42/patente/corregir");
    });
  });

  describe("with records", () => {
    it("should order the list from the most recent", async () => {
      await renderPage();
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(items.map((item) => item.querySelector('[id$="-km"]')?.textContent)).toEqual([
        "45.200 km",
        "45.000 km",
        "30.000 km",
      ]);
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage();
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
      expect(mockedService.getVehicle).toHaveBeenCalledTimes(2);
      expect(mockedService.getVehicle).toHaveBeenLastCalledWith(42);
      const content = jest.mocked(LogbookPdfService.renderLogbookPdf).mock.calls[0]?.[0];
      expect(content?.pages).toHaveLength(4);
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
      expect(screen.getByRole("status")).toHaveTextContent("");
    });

    it("should show Armando la libreta… while waiting for the data", async () => {
      const { container } = await renderPage();
      const pending = deferred<ApiResult<Vehicle>>();
      mockedService.getVehicle.mockReturnValue(pending.promise);
      const user = userEvent.setup();
      const button = screen.getByRole("button", { name: "Descargar libreta" });
      await user.click(button);
      expect(screen.getByRole("status")).toHaveTextContent("Armando la libreta…");
      expect(button).toHaveAttribute("aria-disabled", "true");
      await user.click(button);
      expect(mockedService.getVehicle).toHaveBeenCalledTimes(2);
      expect(await axe(container)).toHaveNoViolations();
      await act(async () => {
        pending.resolve(apiNetworkError());
        await pending.promise;
      });
    });

    it("should show downloadError without connection and enable the button again", async () => {
      await renderPage();
      mockedService.getVehicle.mockResolvedValue(apiNetworkError());
      const user = userEvent.setup();
      const button = screen.getByRole("button", { name: "Descargar libreta" });
      await user.click(button);
      await waitFor(() => {
        expect(screen.getByRole("status")).toHaveTextContent(downloadError);
      });
      expect(DownloadService.downloadFile).not.toHaveBeenCalled();
      expect(button).not.toHaveAttribute("aria-disabled");
    });

    it("should show downloadError if building the PDF fails", async () => {
      await renderPage();
      jest.mocked(LogbookPdfService.renderLogbookPdf).mockRejectedValue(new Error("pdf"));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      await waitFor(() => {
        expect(screen.getByRole("status")).toHaveTextContent(downloadError);
      });
      expect(DownloadService.downloadFile).not.toHaveBeenCalled();
    });

    it("should show the empty message without services and not build anything", async () => {
      await renderPage(createMockEmptyVehicle());
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      await waitFor(() => {
        expect(screen.getByRole("status")).toHaveTextContent("Todavía no cargaste ningún service.");
      });
      expect(LogbookPdfService.renderLogbookPdf).not.toHaveBeenCalled();
      expect(DownloadService.downloadFile).not.toHaveBeenCalled();
    });
  });

  describe("logbook of each vehicle (US4)", () => {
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

    it("should not download a vehicle without services although other vehicles have (escenario 3)", async () => {
      await renderPage({ id: 61, plate: "123 ABC", records: [] }, ["/", "/vehiculos/61"]);
      await download();
      await waitFor(() => {
        expect(screen.getByRole("status")).toHaveTextContent("Todavía no cargaste ningún service.");
      });
      expect(LogbookPdfService.renderLogbookPdf).not.toHaveBeenCalled();
      expect(DownloadService.downloadFile).not.toHaveBeenCalled();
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

    it("should go to Mis vehículos with vehicleDeletedElsewhere and not download on vehicleNotFound (CA15)", async () => {
      await renderPage();
      mockedService.getVehicle.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      await download();
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/");
      expect(screen.getByText(vehicleDeletedElsewhere)).toHaveAttribute("role", "alert");
      expect(LogbookPdfService.renderLogbookPdf).not.toHaveBeenCalled();
      expect(DownloadService.downloadFile).not.toHaveBeenCalled();
    });
  });

  describe("delete record", () => {
    const question = "¿Eliminar el service del 15/03/2026 a 45.000 km? No se puede deshacer.";

    it("should open the confirmation with the question", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" }));
      const dialog = screen.getByRole("dialog");
      expect(dialog).toHaveAttribute("open");
      expect(dialog).toHaveAccessibleName(question);
    });

    it("should keep the record with Cancelar and focus the opener", async () => {
      await renderPage();
      const user = userEvent.setup();
      const opener = within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" });
      await user.click(opener);
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" })
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
      expect(opener).toHaveFocus();
      expect(mockedService.deleteRecord).not.toHaveBeenCalled();
    });

    it("should show Eliminando… while waiting and remove it with ok", async () => {
      await renderPage();
      const pending = deferred<ApiResult<null>>();
      mockedService.deleteRecord.mockReturnValue(pending.promise);
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
      expect(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminando…" })
      ).toHaveAttribute("aria-disabled", "true");
      await act(async () => {
        pending.resolve(apiOk(null, 204));
        await pending.promise;
      });
      expect(mockedService.deleteRecord).toHaveBeenCalledWith(42, 3);
      expect(screen.queryByText("45.000 km")).not.toBeInTheDocument();
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(2);
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toHaveFocus();
    });

    it("should close the dialog and show saveError without connection", async () => {
      await renderPage();
      mockedService.deleteRecord.mockResolvedValue(apiNetworkError());
      await confirmDeleteRecord("45.000 km");
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.getByRole("alert")).toHaveTextContent(saveError);
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
    });

    it("should have no accessibility violations with the dialog open", async () => {
      const { container } = await renderPage();
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" }));
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("vehicle", () => {
    const question =
      "¿Eliminar el vehículo AB 123 CD y todos sus services? No se puede deshacer. Si querés una copia, descargá la libreta antes.";

    it("should open the confirmation with the question", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      expect(screen.getByRole("dialog")).toHaveAccessibleName(question);
    });

    it("should keep everything with Cancelar and focus the opener", async () => {
      await renderPage();
      const user = userEvent.setup();
      const opener = screen.getByRole("button", { name: "Eliminar vehículo" });
      await user.click(opener);
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" })
      );
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      expect(opener).toHaveFocus();
      expect(mockedService.deleteVehicle).not.toHaveBeenCalled();
    });

    it("should go to Mis vehículos without a notice with Eliminar (FR-008)", async () => {
      await renderPage();
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
      expect(mockedService.deleteVehicle).toHaveBeenCalledWith(42);
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/");
      expect(screen.queryByText(vehicleDeletedElsewhere)).not.toBeInTheDocument();
    });

    it("should close the dialog and show saveError without connection", async () => {
      await renderPage();
      mockedService.deleteVehicle.mockResolvedValue(apiNetworkError());
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.getByRole("alert")).toHaveTextContent(saveError);
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
    });
  });

  describe("changes from another device (RN5)", () => {
    it("should show serviceDeletedElsewhere when it arrives with that notice", async () => {
      await renderPage(createMockVehicle(), [
        { pathname: "/vehiculos/42", state: { notice: "serviceDeletedElsewhere" } },
      ]);
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Este service fue eliminado desde otro dispositivo."
      );
    });

    it("should go to Mis vehículos with vehicleDeletedElsewhere when deleting a service of a deleted vehicle", async () => {
      await renderPage();
      mockedService.deleteRecord.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      await confirmDeleteRecord("45.000 km");
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(screen.getByText(vehicleDeletedElsewhere)).toHaveAttribute("role", "alert");
    });

    it("should go to Mis vehículos with vehicleDeletedElsewhere when downloading a deleted vehicle", async () => {
      await renderPage();
      mockedService.getVehicle.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(screen.getByText(vehicleDeletedElsewhere)).toBeInTheDocument();
      expect(DownloadService.downloadFile).not.toHaveBeenCalled();
    });

    it("should remove a service the server no longer has without any message", async () => {
      await renderPage();
      mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
      await confirmDeleteRecord("45.000 km");
      await waitFor(() => {
        expect(screen.queryByText("45.000 km")).not.toBeInTheDocument();
      });
      expect(screen.getByRole("alert")).toBeEmptyDOMElement();
    });
  });

  describe("arrival notice", () => {
    const deletedElsewhere = "Este service fue eliminado desde otro dispositivo.";

    const renderWithNotice = async (): Promise<void> => {
      await renderPage(createMockVehicle(), [
        { pathname: "/vehiculos/42", state: { notice: "serviceDeletedElsewhere" } },
      ]);
      expect(screen.getByRole("alert")).toHaveTextContent(deletedElsewhere);
    };

    it("should clear the notice after deleting another service", async () => {
      await renderWithNotice();
      mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
      await confirmDeleteRecord("45.000 km");
      await waitFor(() => {
        expect(screen.queryByText("45.000 km")).not.toBeInTheDocument();
      });
      expect(screen.getByRole("alert")).toBeEmptyDOMElement();
    });

    it("should not show the notice again when coming back from another screen", async () => {
      await renderWithNotice();
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Editar" }));
      await screen.findByRole("heading", { level: 1, name: "Editar service" });
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      expect(screen.getByRole("alert")).toBeEmptyDOMElement();
      expect(mockedService.getVehicle).toHaveBeenCalledTimes(1);
    });
  });

  describe("actions", () => {
    it("should have exactly the five vehicle actions, in order", async () => {
      const { container } = await renderPage(createMockEmptyVehicle());
      expect(getActionNames(container)).toEqual([
        "Volver a Mis vehículos",
        "Cargar service",
        "Descargar libreta",
        "Corregir patente",
        "Eliminar vehículo",
      ]);
    });
  });

  describe("back to Mis vehículos (FR-005, CA7)", () => {
    it("should be the first control after the heading, before Cargar service", async () => {
      await renderPage();
      const heading = screen.getByRole("heading", { level: 1, name: "AB 123 CD" });
      const back = screen.getByRole("button", { name: "Volver a Mis vehículos" });
      const add = screen.getByRole("button", { name: "Cargar service" });
      expect(heading.compareDocumentPosition(back) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING
      );
      expect(back.compareDocumentPosition(add) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING
      );
      const controls = Array.from(
        document.querySelectorAll<HTMLElement>("main a, main button, main input")
      );
      expect(controls[0]).toBe(back);
    });

    it("should go back to / when it came from Mis vehículos", async () => {
      await renderPage(createMockVehicle(), ["/", "/vehiculos/42"]);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Volver a Mis vehículos" }));
      expect(await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })).toHaveFocus();
      expect(currentPath()).toBe("/");
    });

    it("should go to / with replace when it was opened directly", async () => {
      await renderPage(createMockVehicle(), ["/vehiculos/42"]);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Volver a Mis vehículos" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
      ).toBeInTheDocument();
      expect(currentPath()).toBe("/");
      await act(async () => {
        await probeNavigate?.(-1);
      });
      expect(currentPath()).toBe("/");
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage();
      expect(screen.getByRole("button", { name: "Volver a Mis vehículos" })).toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
