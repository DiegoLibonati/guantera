import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";
import type { Me } from "@/types/app";

import DownloadService from "@/services/downloadService";
import LogbookPdfService from "@/services/logbookPdfService";
import VehicleService from "@/services/vehicleService";

import { renderApp } from "@tests/__mocks__/render.mock";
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

const renderPage = async (me: Me = createMockMe()): Promise<RenderResult> => {
  mockedService.getMe.mockResolvedValue(apiOk(me));
  const result = renderApp(["/"]);
  await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
  return result;
};

const getActionNames = (container: HTMLElement): (string | null)[] =>
  Array.from(container.querySelectorAll(".home-page__actions button")).map(
    (button) => button.textContent
  );

const getItemByKm = (km: string): HTMLElement => {
  const item = within(screen.getByRole("list"))
    .getAllByRole("listitem")
    .find((element) => element.querySelector('[id$="-km"]')?.textContent === km);
  if (!item) throw new Error("sin item");
  return item;
};

describe("HomePage", () => {
  describe("with an empty vehicle", () => {
    it("should focus the plate heading on mount", async () => {
      await renderPage(createMockMe(createMockEmptyVehicle()));
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toHaveFocus();
    });

    it("should show the session email right after the heading, where the v1 notice was", async () => {
      await renderPage(createMockMe(createMockEmptyVehicle()));
      const heading = screen.getByRole("heading", { level: 1, name: "AB 123 CD" });
      const email = screen.getByText("Entraste como ana@mail.com");
      expect(heading.nextElementSibling).toContainElement(email);
    });

    it("should not show the v1 storage notice", async () => {
      await renderPage(createMockMe(createMockEmptyVehicle()));
      expect(
        screen.queryByText(
          "Tus datos se guardan solo en este dispositivo. Descargá la libreta para tener una copia."
        )
      ).not.toBeInTheDocument();
    });

    it("should show the empty list message and no list", async () => {
      await renderPage(createMockMe(createMockEmptyVehicle()));
      expect(screen.getByText("Todavía no cargaste ningún service.").tagName).toBe("P");
      expect(screen.queryByRole("list")).not.toBeInTheDocument();
    });

    it("should go to the form with Cargar service", async () => {
      await renderPage(createMockMe(createMockEmptyVehicle()));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Cargar service" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Cargar service" })
      ).toBeInTheDocument();
    });

    it("should have exactly the four main actions, in order", async () => {
      const { container } = await renderPage(createMockMe(createMockEmptyVehicle()));
      expect(getActionNames(container)).toEqual([
        "Cargar service",
        "Descargar libreta",
        "Corregir patente",
        "Eliminar vehículo",
      ]);
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage(createMockMe(createMockEmptyVehicle()));
      expect(await axe(container)).toHaveNoViolations();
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
    it("should ask for the latest data and build the logbook with that response", async () => {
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
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(latest)));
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
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
      const content = jest.mocked(LogbookPdfService.renderLogbookPdf).mock.calls[0]?.[0];
      expect(content?.pages).toHaveLength(4);
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
      expect(screen.getByRole("status")).toHaveTextContent("");
    });

    it("should show Armando la libreta… while waiting for the data", async () => {
      const { container } = await renderPage();
      const pending = deferred<ApiResult<Me>>();
      mockedService.getMe.mockReturnValue(pending.promise);
      const user = userEvent.setup();
      const button = screen.getByRole("button", { name: "Descargar libreta" });
      await user.click(button);
      expect(screen.getByRole("status")).toHaveTextContent("Armando la libreta…");
      expect(button).toHaveAttribute("aria-disabled", "true");
      await user.click(button);
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
      expect(await axe(container)).toHaveNoViolations();
      await act(async () => {
        pending.resolve(apiNetworkError());
        await pending.promise;
      });
    });

    it("should show downloadError without connection and enable the button again", async () => {
      await renderPage();
      mockedService.getMe.mockResolvedValue(apiNetworkError());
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
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      jest.mocked(LogbookPdfService.renderLogbookPdf).mockRejectedValue(new Error("pdf"));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      await waitFor(() => {
        expect(screen.getByRole("status")).toHaveTextContent(downloadError);
      });
      expect(DownloadService.downloadFile).not.toHaveBeenCalled();
    });

    it("should show the empty message without services and not build anything", async () => {
      await renderPage(createMockMe(createMockEmptyVehicle()));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      await waitFor(() => {
        expect(screen.getByRole("status")).toHaveTextContent("Todavía no cargaste ningún service.");
      });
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
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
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

    it("should go to the plate correction with Corregir patente", async () => {
      await renderPage();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Corregir patente" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Corregir patente" })
      ).toBeInTheDocument();
    });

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

    it("should leave the account without vehicle with Eliminar", async () => {
      await renderPage();
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
      expect(mockedService.deleteVehicle).toHaveBeenCalledWith(42);
      expect(
        await screen.findByRole("heading", { level: 1, name: "Ingresá la patente de tu vehículo" })
      ).toBeInTheDocument();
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

  describe("changes from another device (RN7)", () => {
    it("should show serviceDeletedElsewhere when it arrives with that notice", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      renderApp([{ pathname: "/", state: { notice: "serviceDeletedElsewhere" } }]);
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Este service fue eliminado desde otro dispositivo."
      );
    });

    it("should go to P1 with vehicleDeletedElsewhere when deleting a service of a deleted vehicle", async () => {
      await renderPage();
      mockedService.deleteRecord.mockResolvedValue(apiHttpError(404, { code: "vehicleNotFound" }));
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
      expect(
        await screen.findByText("Este vehículo fue eliminado desde otro dispositivo.")
      ).toBeInTheDocument();
      expect(
        screen.getByRole("heading", { level: 1, name: "Ingresá la patente de tu vehículo" })
      ).toBeInTheDocument();
    });

    it.each([
      ["no vehicle", null],
      ["another id", { ...createMockVehicle(), id: 43 }],
    ])(
      "should go to P1 with vehicleDeletedElsewhere when downloading with %s",
      async (_case, latest) => {
        await renderPage();
        mockedService.getMe.mockResolvedValue(apiOk(createMockMe(latest)));
        const user = userEvent.setup();
        await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
        expect(
          await screen.findByText("Este vehículo fue eliminado desde otro dispositivo.")
        ).toBeInTheDocument();
        expect(DownloadService.downloadFile).not.toHaveBeenCalled();
      }
    );

    it("should remove a service the server no longer has without any message (escenario 5)", async () => {
      await renderPage();
      mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
      await waitFor(() => {
        expect(screen.queryByText("45.000 km")).not.toBeInTheDocument();
      });
      expect(screen.getByRole("alert")).toBeEmptyDOMElement();
    });
  });

  describe("arrival notice", () => {
    const deletedElsewhere = "Este service fue eliminado desde otro dispositivo.";

    const renderWithNotice = async (): Promise<void> => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      renderApp([{ pathname: "/", state: { notice: "serviceDeletedElsewhere" } }]);
      await screen.findByRole("heading", { level: 1, name: "AB 123 CD" });
      expect(screen.getByRole("alert")).toHaveTextContent(deletedElsewhere);
    };

    it("should clear the notice after deleting another service", async () => {
      await renderWithNotice();
      mockedService.deleteRecord.mockResolvedValue(apiOk(null, 204));
      const user = userEvent.setup();
      await user.click(within(getItemByKm("45.000 km")).getByRole("button", { name: "Eliminar" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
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
    });
  });
});
