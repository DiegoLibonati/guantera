import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps, NavigateFunction } from "react-router";
import type { ApiResult } from "@/types/api";
import type { Me, Vehicle } from "@/types/app";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { GuanteraRouter } from "@/router/GuanteraRouter";

import { HOVER_QUERY } from "@/constants/vars";

import { AddressProbe } from "@tests/__mocks__/addressProbe.mock";
import { expectNoAnnouncedIcon, expectOnlyRn3IconButtons } from "@tests/__mocks__/icon.mock";
import { setMediaQuery } from "@tests/__mocks__/matchMedia.mock";
import { renderApp, renderAppStrict, renderWithProvider } from "@tests/__mocks__/render.mock";
import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockEmptyVehicle,
  createMockFullVehicleList,
  createMockMe,
  createMockRecords37,
  createMockVehicle,
  createMockVehicleSummaryList,
  deferred,
} from "@tests/__mocks__/vehicle.mock";
import { serveAccount, serveVehicles } from "@tests/__mocks__/vehicleServer.mock";

jest.mock("@/services/vehicleService");
jest.mock("@/services/accountService");

const mockedService = jest.mocked(VehicleService);
const mockedAccounts = jest.mocked(AccountService);

const myVehicles = "Mis vehículos";

const FIRST_VIEW = { page: 1, query: "", year: null };

const Navigator = ({ paths = [] }: { paths?: string[] }): JSX.Element => {
  const navigate = useNavigate();
  return (
    <>
      {paths.map((path) => (
        <button
          key={path}
          type="button"
          onClick={() => {
            void navigate(path);
          }}
        >
          {`ir a ${path}`}
        </button>
      ))}
      <button
        type="button"
        onClick={() => {
          void navigate(-1);
        }}
      >
        volver
      </button>
      <button
        type="button"
        onClick={() => {
          void navigate("/");
        }}
      >
        ir a la raíz
      </button>
    </>
  );
};

const renderWithNavigator = (
  entries: NonNullable<MemoryRouterProps["initialEntries"]>,
  paths: string[] = []
): RenderResult =>
  renderWithProvider(
    <>
      <GuanteraRouter />
      <Navigator paths={paths} />
      <AddressProbe />
    </>,
    entries
  );

const currentAddress = (): string | null => screen.getByTestId("address").textContent;

const findHeading = async (name: string): Promise<HTMLElement> => {
  await waitFor(() => {
    expect(document.querySelector(".skeleton-list, .auth-card__skeleton")).toBeNull();
    expect(screen.getByRole("heading", { level: 1, name })).toBeInTheDocument();
  });
  return screen.getByRole("heading", { level: 1, name });
};

const findWindow = (name: string): Promise<HTMLElement> => screen.findByRole("dialog", { name });

const vehicleLink = (plate: string, count: string): RegExp =>
  new RegExp(`^${plate} ${count}( Último: .*)?$`);

const signedIn = (): void => {
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
  serveVehicles([createMockVehicle(), { id: 57, plate: "A 123 BCD", records: [] }]);
};

const logoutFromMenu = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
  await user.click(await screen.findByRole("button", { name: "Menú de la cuenta" }));
  await user.click(await screen.findByRole("menuitem", { name: "Cerrar sesión" }));
};

const backToMyVehicles = (): HTMLElement =>
  screen.queryByRole("link", { name: "Mis vehículos" }) ??
  screen.getByRole("button", { name: "Mis vehículos" });

describe("GuanteraRouter", () => {
  describe("bug of T076 of v3 (FR-018, CL24)", () => {
    it("should reach Mis vehículos with a single tap after serviceNotFound", async () => {
      signedIn();
      mockedService.updateRecord.mockResolvedValue(apiHttpError(404, { code: "serviceNotFound" }));
      renderApp(["/"]);
      const user = userEvent.setup();
      await user.click(await screen.findByRole("link", { name: /AB 123 CD/ }));
      await findHeading("AB 123 CD");
      await user.click(screen.getAllByRole("button", { name: /^Editar service del / })[0]!);
      await user.click(await screen.findByRole("button", { name: "Guardar" }));
      expect(
        await screen.findByText("Este service fue eliminado desde otro dispositivo.")
      ).toBeInTheDocument();

      await user.click(backToMyVehicles());

      expect(await findHeading(myVehicles)).toBeInTheDocument();
    });
  });

  describe("windows with their own address (FR-005, CL21, CL22, R7, R9)", () => {
    beforeEach(signedIn);

    it("should show the service of the new address when it changes from one window to another", async () => {
      const editFirst = "/vehiculos/42/services/1/editar";
      const editThird = "/vehiculos/42/services/3/editar";
      const addRecord = "/vehiculos/42/services/nuevo";
      renderWithNavigator([editFirst], [editThird, addRecord, editFirst]);
      const user = userEvent.setup();
      const workDone = async (title: string): Promise<HTMLElement> =>
        within(await findWindow(title)).getByLabelText("Qué se hizo");
      await waitFor(async () => {
        expect(await workDone("Editar service")).toHaveValue("Cambio de aceite y filtro de aceite");
      });
      await user.click(screen.getByRole("button", { name: `ir a ${editThird}` }));
      await waitFor(async () => {
        expect(await workDone("Editar service")).toHaveValue("Rotación de cubiertas");
      });
      await user.click(screen.getByRole("button", { name: `ir a ${addRecord}` }));
      await waitFor(async () => {
        expect(await workDone("Agregar service")).toHaveValue("");
      });
      await user.click(screen.getByRole("button", { name: `ir a ${editFirst}` }));
      await waitFor(async () => {
        expect(await workDone("Editar service")).toHaveValue("Cambio de aceite y filtro de aceite");
      });
    });

    it("should show Mis vehículos below the window at /vehiculos/nuevo", async () => {
      renderApp(["/vehiculos/nuevo"]);
      expect(await findWindow("Agregar vehículo")).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1, name: myVehicles })).toBeInTheDocument();
      expect(await screen.findByRole("list")).toBeInTheDocument();
    });

    it("should not take vehiculos/nuevo as a vehicleId", async () => {
      renderApp(["/vehiculos/nuevo"]);
      await findWindow("Agregar vehículo");
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
    });

    it.each([
      ["/vehiculos/42/services/nuevo", "Agregar service"],
      ["/vehiculos/42/services/3/editar", "Editar service"],
      ["/vehiculos/42/patente/corregir", "Corregir patente"],
    ])("should show the vehicle below the window at %s", async (path, title) => {
      renderApp([path]);
      expect(await findWindow(title)).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
    });

    describe.each([
      ["Agregar vehículo", "/", "Agregar vehículo", myVehicles],
      ["Agregar service", "/vehiculos/42", "Agregar service", "AB 123 CD"],
      ["Corregir patente", "/vehiculos/42", "Corregir patente", "AB 123 CD"],
    ])("the window opened with %s", (opener, screenPath, title, screenTitle) => {
      const openWindow = async (): Promise<ReturnType<typeof userEvent.setup>> => {
        renderWithNavigator(["/", screenPath]);
        await findHeading(screenTitle);
        await screen.findAllByRole("button", { name: opener });
        const user = userEvent.setup();
        await user.click(screen.getAllByRole("button", { name: opener })[0]!);
        await findWindow(title);
        return user;
      };

      it("should close with Atrás and stay on the screen without asking again", async () => {
        const user = await openWindow();
        const meCalls = mockedService.getMe.mock.calls.length;
        const vehicleCalls = mockedService.searchRecords.mock.calls.length;
        await user.click(screen.getByRole("button", { name: "volver" }));
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });
        expect(screen.getByRole("heading", { level: 1, name: screenTitle })).toBeInTheDocument();
        expect(mockedService.getMe).toHaveBeenCalledTimes(meCalls);
        expect(mockedService.searchRecords).toHaveBeenCalledTimes(vehicleCalls);
      });

      it("should close with Cancelar and give the focus back to the button that opened it", async () => {
        const user = await openWindow();
        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });
        expect(screen.getAllByRole("button", { name: opener })[0]).toHaveFocus();
      });

      it("should close with Escape without saving", async () => {
        await openWindow();
        fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });
        expect(screen.getByRole("heading", { level: 1, name: screenTitle })).toBeInTheDocument();
        expect(mockedService.addVehicle).not.toHaveBeenCalled();
        expect(mockedService.addRecord).not.toHaveBeenCalled();
        expect(mockedService.updatePlate).not.toHaveBeenCalled();
        expect(mockedAccounts.deleteAccount).not.toHaveBeenCalled();
      });
    });

    it("should give the focus back to Editar of the service after closing its window", async () => {
      renderApp(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      const edit = screen.getAllByRole("button", { name: /^Editar service del / })[1]!;
      await user.click(edit);
      await findWindow("Editar service");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.getAllByRole("button", { name: /^Editar service del / })[1]).toHaveFocus();
    });

    it("should not mount the screen below again nor ask for the vehicle when a window opens and closes", async () => {
      renderApp(["/", "/vehiculos/42"]);
      const heading = await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar service" }));
      await findWindow("Agregar service");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBe(heading);
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
    });

    it("should reach Mis vehículos in one tap after entering a window directly, and go back to the vehicle with Atrás", async () => {
      renderWithNavigator(["/vehiculos/42/patente/corregir"]);
      await findWindow("Corregir patente");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      await user.click(backToMyVehicles());
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "volver" }));
      expect(await findHeading("AB 123 CD")).toBeInTheDocument();
    });
  });

  describe("toasts and fixed messages (FR-014, FR-016, RN10, CL10)", () => {
    beforeEach(signedIn);

    it("should replace Service guardado. with Vehículo eliminado. on another screen (CL10)", async () => {
      jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0), advanceTimers: true });
      mockedService.addRecord.mockImplementation((_vehicleId, _requestId, data) =>
        Promise.resolve(apiOk({ id: 9, ...data }, 201))
      );
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      renderApp(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.click(screen.getByRole("button", { name: "Agregar service" }));
      await findWindow("Agregar service");
      await user.type(screen.getByLabelText("Kilometraje"), "50000");
      await user.type(screen.getByLabelText("Qué se hizo"), "Cambio de aceite");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByText("Service guardado.")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar vehículo" })
      );
      expect(await screen.findByText("Vehículo eliminado.")).toBeInTheDocument();
      expect(screen.queryByText("Service guardado.")).not.toBeInTheDocument();
      expect(screen.getAllByText(/Service guardado\.|Vehículo eliminado\./)).toHaveLength(1);
      jest.useRealTimers();
    });

    it("should keep a fixed message until the next action, like Descargar libreta (FR-016)", async () => {
      mockedService.updateRecord.mockResolvedValue(apiHttpError(404, { code: "serviceNotFound" }));
      renderApp(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await user.click(screen.getAllByRole("button", { name: /^Editar service del / })[0]!);
      await findWindow("Editar service");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      const message = "Este service fue eliminado desde otro dispositivo.";
      expect(await screen.findByText(message)).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Corregir patente" }));
      await findWindow("Corregir patente");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.queryByText(message)).not.toBeInTheDocument();
    });

    it("should take the fixed message away when tapping Descargar libreta", async () => {
      mockedService.updateRecord.mockResolvedValue(apiHttpError(404, { code: "serviceNotFound" }));
      renderApp(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await user.click(screen.getAllByRole("button", { name: /^Editar service del / })[0]!);
      await findWindow("Editar service");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      const message = "Este service fue eliminado desde otro dispositivo.";
      expect(await screen.findByText(message)).toBeInTheDocument();
      mockedService.getVehicle.mockResolvedValue(apiNetworkError());
      await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
      expect(screen.queryByText(message)).not.toBeInTheDocument();
    });
  });

  describe("with a session", () => {
    beforeEach(signedIn);

    it("should show Mis vehículos at / with a single getMe (CA1, RN4)", async () => {
      renderApp(["/"]);
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(
        await screen.findByRole("link", { name: vehicleLink("AB 123 CD", "3 services") })
      ).toBeVisible();
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
    });

    it("should show Agregar vehículo at /vehiculos/nuevo", async () => {
      renderApp(["/vehiculos/nuevo"]);
      expect(await findWindow("Agregar vehículo")).toBeInTheDocument();
    });

    it("should show the vehicle at /vehiculos/42, also after mounting the app again (CA8)", async () => {
      const { unmount } = renderApp(["/vehiculos/42"]);
      expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, FIRST_VIEW);
      unmount();
      renderApp(["/vehiculos/42"]);
      expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(2);
    });

    it.each(["/services/nuevo", "/patente/corregir", "/cualquier-cosa"])(
      "should redirect %s to Mis vehículos",
      async (path) => {
        renderApp([path]);
        expect(await findHeading(myVehicles)).toBeInTheDocument();
      }
    );
  });

  describe("adding a vehicle", () => {
    it("should open the new vehicle without asking for its services and go back to Mis vehículos, not the form (escenarios 3 y 4)", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe([])));
      mockedService.addVehicle.mockResolvedValue(apiOk({ id: 42, plate: "AB 123 CD" }, 201));
      renderWithNavigator(["/"]);
      await screen.findByText("Todavía no agregaste ningún vehículo.");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      await user.type(await screen.findByLabelText("Patente"), "ab-123-cd");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      expect(screen.getByText("Todavía no cargaste ningún service.")).toBeInTheDocument();
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
      mockedService.getMe.mockResolvedValue(
        apiOk(createMockMe([{ id: 42, plate: "AB 123 CD", recordCount: 0, lastRecord: null }]))
      );
      await user.click(screen.getByRole("button", { name: "volver" }));
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(
        await screen.findByRole("link", { name: vehicleLink("AB 123 CD", "Sin services") })
      ).toBeInTheDocument();
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
    });
  });

  describe("opening a vehicle and going back", () => {
    beforeEach(signedIn);

    it("should open the vehicle from the list and ask for the list again when going back (FR-014)", async () => {
      renderWithNavigator(["/"]);
      const user = userEvent.setup();
      await user.click(
        await screen.findByRole("link", { name: vehicleLink("AB 123 CD", "3 services") })
      );
      expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, FIRST_VIEW);
      await user.click(screen.getByRole("button", { name: "volver" }));
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(await screen.findByRole("list")).toBeInTheDocument();
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
    });

    it("should ask for the list again after opening Guantera directly in a vehicle", async () => {
      renderWithNavigator(["/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "ir a la raíz" }));
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(await screen.findByRole("list")).toBeInTheDocument();
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
    });

    it("should keep the list below /vehiculos/nuevo without asking again after Cancelar", async () => {
      renderApp(["/vehiculos/nuevo"]);
      await findWindow("Agregar vehículo");
      expect(await screen.findByRole("list")).toBeInTheDocument();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.getByRole("heading", { level: 1, name: myVehicles })).toBeInTheDocument();
      expect(screen.getByRole("list")).toBeInTheDocument();
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
    });
  });

  describe("not found", () => {
    beforeEach(signedIn);

    it("should show the not found state inside the window for a service that is not in the vehicle", async () => {
      renderApp(["/vehiculos/42/services/999/editar"]);
      const window = await findWindow("Editar service");
      expect(
        within(window).getByRole("heading", { level: 2, name: "No encontramos lo que buscás." })
      ).toBeInTheDocument();
      const user = userEvent.setup();
      await user.click(within(window).getByRole("link", { name: "Ir a Mis vehículos" }));
      expect(await findHeading(myVehicles)).toBeInTheDocument();
    });
  });

  describe("deleting the vehicle", () => {
    it("should go to Mis vehículos, which asks for the list again", async () => {
      signedIn();
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      renderApp(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(createMockMe().vehicles.slice(1))));
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar vehículo" })
      );
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(
        await screen.findByRole("link", { name: vehicleLink("A 123 BCD", "Sin services") })
      ).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /AB 123 CD/ })).not.toBeInTheDocument();
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
    });
  });

  describe("without a session", () => {
    beforeEach(() => {
      mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
    });

    it.each(["/", "/vehiculos/42", "/vehiculos/nuevo"])(
      "should show Iniciá sesión at %s and no data",
      async (path) => {
        renderApp([path]);
        expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Crear una cuenta" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Me olvidé la contraseña" })).toBeInTheDocument();
        expect(screen.queryByText("AB 123 CD")).not.toBeInTheDocument();
        expect(mockedService.searchRecords).not.toHaveBeenCalled();
      }
    );

    it("should go to Mis vehículos and not to the vehicle after logging in from /vehiculos/42 (CL20)", async () => {
      mockedAccounts.login.mockResolvedValue(apiOk({ email: "ana@mail.com" }));
      serveVehicles([createMockVehicle()]);
      renderApp(["/vehiculos/42"]);
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText("Email"), "ana@mail.com");
      await user.type(screen.getByLabelText("Contraseña"), "auto1234");
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      await user.click(screen.getByRole("button", { name: "Entrar" }));
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { level: 1, name: "AB 123 CD" })
      ).not.toBeInTheDocument();
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
    });

    it("should go from the signup to the confirmation page with confirmSent", async () => {
      mockedAccounts.createAccount.mockResolvedValue(apiOk({ email: "ana@mail.com" }, 201));
      renderApp(["/crear-cuenta"]);
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText("Email"), "ana@mail.com");
      await user.type(screen.getByLabelText("Contraseña"), "auto1234");
      await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
      expect(
        await screen.findByText(
          "Te enviamos un enlace a ana@mail.com. Tocalo para entrar a Guantera. Si no lo ves, revisá el correo no deseado."
        )
      ).toBeInTheDocument();
    });

    it("should end in Mis vehículos with noVehicles and the email after the confirmation link (CA2)", async () => {
      mockedService.getMe.mockReset();
      mockedService.getMe.mockResolvedValueOnce(apiHttpError(401, { code: "noSession" }));
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe([])));
      mockedAccounts.confirmEmail.mockResolvedValue(apiOk({ email: "ana@mail.com" }));
      renderApp(["/confirmar-email/tok"]);
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(await screen.findByText("Todavía no agregaste ningún vehículo.")).toBeInTheDocument();
      expect(screen.getByText("ana@mail.com")).toBeInTheDocument();
      expect(mockedAccounts.confirmEmail).toHaveBeenCalledWith("tok");
    });

    it("should go to the confirmation page with confirmPending for an unconfirmed account", async () => {
      mockedAccounts.login.mockResolvedValue(
        apiHttpError(403, { code: "emailNotConfirmed", email: "ana@mail.com" })
      );
      renderApp(["/iniciar-sesion"]);
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText("Email"), "ana@mail.com");
      await user.type(screen.getByLabelText("Contraseña"), "auto1234");
      await user.click(screen.getByRole("button", { name: "Entrar" }));
      expect(
        await screen.findByText(
          "Todavía no confirmaste tu email. Revisá el enlace que te mandamos a ana@mail.com o pedí uno nuevo."
        )
      ).toBeInTheDocument();
    });
  });

  it("should show sessionClosed in the login when the session closed", async () => {
    mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
    renderApp(["/"]);
    expect(
      await screen.findByText("Tu sesión se cerró. Iniciá sesión de nuevo.")
    ).toBeInTheDocument();
  });

  it.each(["/iniciar-sesion", "/crear-cuenta", "/recuperar-contrasena"])(
    "should go from %s to Mis vehículos with a session",
    async (path) => {
      signedIn();
      renderApp([path]);
      expect(await findHeading(myVehicles)).toBeInTheDocument();
    }
  );

  describe("password recovery", () => {
    it("should go from Me olvidé la contraseña in L1 to L5 without a session", async () => {
      mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
      renderApp(["/iniciar-sesion"]);
      const user = userEvent.setup();
      await user.click(await screen.findByRole("link", { name: "Me olvidé la contraseña" }));
      expect(await findHeading("Recuperá tu contraseña")).toBeInTheDocument();
    });

    it.each([
      ["without a session", apiHttpError<never>(401, { code: "noSession" })],
      ["with a session", apiOk(createMockMe())],
    ])(
      "should open /contrasena-nueva/tok %s and end in L1 with passwordReset",
      async (_case, me) => {
        mockedService.getMe.mockResolvedValue(me);
        mockedAccounts.checkPasswordReset.mockResolvedValue(apiOk(null, 204));
        mockedAccounts.resetPassword.mockResolvedValue(apiOk(null, 204));
        renderApp(["/contrasena-nueva/tok"]);
        const user = userEvent.setup();
        await user.type(await screen.findByLabelText("Contraseña nueva"), "nueva1234");
        await user.click(screen.getByRole("button", { name: "Guardar contraseña" }));
        expect(
          await screen.findByText("Listo. Ya podés entrar con tu contraseña nueva.")
        ).toHaveAttribute("role", "status");
        expect(
          screen.getByRole("heading", { level: 1, name: "Iniciá sesión" })
        ).toBeInTheDocument();
      }
    );
  });

  describe("logout", () => {
    it.each([
      ["without vehicles", createMockMe([])],
      ["with vehicles", createMockMe()],
    ])("should go from Mis vehículos %s to L1 with Cerrar sesión", async (_case, me) => {
      mockedService.getMe.mockResolvedValue(apiOk(me));
      mockedAccounts.logout.mockResolvedValue(apiOk(null, 204));
      renderApp(["/"]);
      await findHeading(myVehicles);
      const user = userEvent.setup();
      await logoutFromMenu(user);
      expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
    });

    it.each(["/vehiculos/42", "/vehiculos/42/patente/corregir", "/vehiculos/42/services/nuevo"])(
      "should show L1 without data when going back to %s after logging out",
      async (previous) => {
        signedIn();
        mockedAccounts.logout.mockResolvedValue(apiOk(null, 204));
        renderWithNavigator([previous, "/"]);
        const user = userEvent.setup();
        await findHeading(myVehicles);
        await logoutFromMenu(user);
        await findHeading("Iniciá sesión");
        await user.click(screen.getByRole("button", { name: "volver" }));
        expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
        expect(screen.queryByText("AB 123 CD")).not.toBeInTheDocument();
        expect(screen.queryByText("45.200 km")).not.toBeInTheDocument();
      }
    );
  });

  describe("delete account", () => {
    it("should go from /perfil/eliminar-cuenta to L1 without a session", async () => {
      mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
      renderApp(["/perfil/eliminar-cuenta"]);
      expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
    });
  });

  describe("moving from one vehicle to another (US3)", () => {
    const aceite = {
      date: "2026-11-20",
      km: 50000,
      workDone: "Cambio de aceite",
      costCents: null,
    };

    const otherVehicle: Vehicle = { id: 57, plate: "A 123 BCD", records: [] };

    beforeEach(() => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      serveVehicles([createMockVehicle(), otherVehicle]);
    });

    const fillService = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
      const date = await screen.findByLabelText("Fecha");
      await user.clear(date);
      await user.type(date, "20/11/2026");
      await user.type(screen.getByLabelText("Kilometraje"), "50000");
      await user.type(screen.getByLabelText("Qué se hizo"), "Cambio de aceite");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
    };

    it("should reach another vehicle with two taps from a vehicle (SC-002)", async () => {
      renderApp(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await user.click(backToMyVehicles());
      await user.click(
        await screen.findByRole("link", { name: vehicleLink("A 123 BCD", "Sin services") })
      );
      expect(await findHeading("A 123 BCD")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(57, FIRST_VIEW);
    });

    it("should load a service only in its vehicle and keep the services of the other (CA6)", async () => {
      jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0), advanceTimers: true });
      mockedService.addRecord.mockResolvedValue(apiOk({ id: 9, ...aceite }, 201));
      renderApp(["/", "/vehiculos/57"]);
      await findHeading("A 123 BCD");
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.click(screen.getByRole("button", { name: "Agregar service" }));
      await fillService(user);
      expect(await findHeading("A 123 BCD")).toBeInTheDocument();
      expect(mockedService.addRecord).toHaveBeenCalledWith(57, expect.any(String), aceite);
      await user.click(backToMyVehicles());
      await user.click(
        await screen.findByRole("link", { name: vehicleLink("AB 123 CD", "3 services") })
      );
      expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, FIRST_VIEW);
      expect(within(screen.getByRole("list")).getAllByRole("listitem")).toHaveLength(3);
      expect(screen.queryByText("Cambio de aceite")).not.toBeInTheDocument();
      jest.useRealTimers();
    });

    it("should show the new count in Mis vehículos after loading a service (FR-014, escenario 4)", async () => {
      jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0), advanceTimers: true });
      mockedService.addRecord.mockResolvedValue(apiOk({ id: 9, ...aceite }, 201));
      renderApp(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.click(screen.getByRole("button", { name: "Agregar service" }));
      await fillService(user);
      await findHeading("AB 123 CD");
      mockedService.getMe.mockResolvedValue(
        apiOk(
          createMockMe([
            {
              id: 42,
              plate: "AB 123 CD",
              recordCount: 4,
              lastRecord: { date: "2026-03-15", km: 45000 },
            },
            ...createMockMe().vehicles.slice(1),
          ])
        )
      );
      await user.click(backToMyVehicles());
      expect(
        await screen.findByRole("link", { name: vehicleLink("AB 123 CD", "4 services") })
      ).toBeInTheDocument();
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
      jest.useRealTimers();
    });

    it("should ask for the list once per entry and not again by itself (CL21)", async () => {
      renderApp(["/"]);
      const link = vehicleLink("AB 123 CD", "3 services");
      await screen.findByRole("link", { name: link });
      const user = userEvent.setup();
      await user.click(screen.getByRole("link", { name: link }));
      await findHeading("AB 123 CD");
      await user.click(backToMyVehicles());
      await screen.findByRole("link", { name: link });
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      await findWindow("Agregar vehículo");
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
    });
  });

  describe("a vehicle deleted from another device (US6, R11)", () => {
    const deletedElsewhere = "Este vehículo fue eliminado desde otro dispositivo.";

    const motorcycle: Vehicle = {
      id: 57,
      plate: "A 123 BCD",
      records: [{ id: 7, date: "2026-03-15", km: 12000, workDone: "Cadena", costCents: null }],
    };

    const notFound = apiHttpError<never>(404, { code: "vehicleNotFound" });

    const listWithout57 = (): ReturnType<typeof createMockMe> =>
      createMockMe(createMockMe().vehicles.filter((vehicle) => vehicle.id !== 57));

    beforeEach(() => {
      jest.useFakeTimers({ now: new Date(2026, 10, 28, 12, 0, 0), advanceTimers: true });
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      serveVehicles([createMockVehicle(), motorcycle]);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    const setupUser = (): ReturnType<typeof userEvent.setup> =>
      userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const expectMyVehiclesWithoutMotorcycle = async (notice: boolean): Promise<void> => {
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(
        await screen.findByRole("link", { name: vehicleLink("AB 123 CD", "3 services") })
      ).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /A 123 BCD/ })).not.toBeInTheDocument();
      if (notice)
        expect(screen.getByText(deletedElsewhere).closest("[role='alert']")).not.toBeNull();
      else expect(screen.queryByText(deletedElsewhere)).not.toBeInTheDocument();
    };

    it.each([
      [
        "saving a service",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          mockedService.addRecord.mockResolvedValue(notFound);
          await user.click(screen.getByRole("button", { name: "Agregar service" }));
          const date = await screen.findByLabelText("Fecha");
          await user.clear(date);
          await user.type(date, "20/11/2026");
          await user.type(screen.getByLabelText("Kilometraje"), "13000");
          await user.type(screen.getByLabelText("Qué se hizo"), "Cubierta");
          await user.click(screen.getByRole("button", { name: "Guardar" }));
        },
      ],
      [
        "correcting the plate",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          mockedService.updatePlate.mockResolvedValue(notFound);
          await user.click(screen.getByRole("button", { name: "Corregir patente" }));
          const input = await screen.findByLabelText("Patente");
          await user.clear(input);
          await user.type(input, "AC 456 DE");
          await user.click(screen.getByRole("button", { name: "Guardar" }));
        },
      ],
      [
        "downloading the logbook",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          mockedService.getVehicle.mockResolvedValue(notFound);
          await user.click(screen.getByRole("button", { name: "Descargar libreta" }));
        },
      ],
      [
        "deleting a service",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          mockedService.deleteRecord.mockResolvedValue(notFound);
          await user.click(screen.getByRole("button", { name: /^Eliminar service del / }));
          await user.click(
            within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
          );
        },
      ],
    ])(
      "should go to Mis vehículos with the notice and the new list when %s (CA15, CL6)",
      async (_action, perform) => {
        renderApp(["/", "/vehiculos/57"]);
        await findHeading("A 123 BCD");
        mockedService.getMe.mockResolvedValue(apiOk(listWithout57()));
        await perform(setupUser());
        await expectMyVehiclesWithoutMotorcycle(true);
      }
    );

    it("should go to Mis vehículos without a notice when deleting a vehicle already deleted (CL14)", async () => {
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      renderApp(["/", "/vehiculos/57"]);
      await findHeading("A 123 BCD");
      mockedService.getMe.mockResolvedValue(apiOk(listWithout57()));
      const user = setupUser();
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar vehículo" })
      );
      await expectMyVehiclesWithoutMotorcycle(false);
    });

    it("should show L8 when mounting the app again at its address, and go back to the list without a notice (CL13, RN5)", async () => {
      const { unmount } = renderApp(["/vehiculos/57"]);
      await findHeading("A 123 BCD");
      unmount();
      mockedService.getMe.mockResolvedValue(apiOk(listWithout57()));
      mockedService.searchRecords.mockResolvedValue(notFound);
      renderApp(["/vehiculos/57"]);
      expect(await findHeading("No encontramos lo que buscás.")).toBeInTheDocument();
      expect(screen.queryByText("A 123 BCD")).not.toBeInTheDocument();
      const user = setupUser();
      await user.click(screen.getByRole("link", { name: "Ir a Mis vehículos" }));
      await expectMyVehiclesWithoutMotorcycle(false);
    });
  });

  describe("correcting, deleting and adding again (US5)", () => {
    const motorcycle: Vehicle = { id: 57, plate: "A 123 BCD", records: [] };

    const deleteOpenVehicle = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar vehículo" })
      );
    };

    beforeEach(() => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
    });

    it("should keep AB 123 CD and its services after deleting A 123 BCD (CA13, escenario 5)", async () => {
      serveVehicles([createMockVehicle(), motorcycle]);
      renderApp(["/", "/vehiculos/57"]);
      await findHeading("A 123 BCD");
      mockedService.getMe.mockResolvedValue(
        apiOk(createMockMe(createMockMe().vehicles.filter((vehicle) => vehicle.id !== 57)))
      );
      const user = userEvent.setup();
      await deleteOpenVehicle(user);
      expect(
        await screen.findByRole("link", { name: vehicleLink("AB 123 CD", "3 services") })
      ).toBeInTheDocument();
      expect(screen.queryByRole("link", { name: /A 123 BCD/ })).not.toBeInTheDocument();
      expect(mockedService.deleteVehicle).toHaveBeenCalledWith(57);
    });

    it("should show noVehicles and Agregar vehículo after deleting the only vehicle (CL7, escenario 6)", async () => {
      mockedService.getMe.mockResolvedValue(
        apiOk(
          createMockMe([
            {
              id: 42,
              plate: "AB 123 CD",
              recordCount: 3,
              lastRecord: { date: "2026-03-15", km: 45000 },
            },
          ])
        )
      );
      serveVehicles([createMockVehicle()]);
      renderApp(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe([])));
      const user = userEvent.setup();
      await deleteOpenVehicle(user);
      expect(await screen.findByText("Todavía no agregaste ningún vehículo.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Agregar vehículo" })).toBeInTheDocument();
    });

    it("should add A 123 BCD again last, without services and at another address (CL12, escenario 7)", async () => {
      const others = createMockMe().vehicles.filter((vehicle) => vehicle.id !== 57);
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(others)));
      mockedService.addVehicle.mockResolvedValue(apiOk({ id: 80, plate: "A 123 BCD" }, 201));
      renderApp(["/"]);
      const user = userEvent.setup();
      await user.click(await screen.findByRole("button", { name: "Agregar vehículo" }));
      await user.type(await screen.findByLabelText("Patente"), "A 123 BCD");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await findHeading("A 123 BCD")).toBeInTheDocument();
      mockedService.getMe.mockResolvedValue(
        apiOk(
          createMockMe([
            ...others,
            { id: 80, plate: "A 123 BCD", recordCount: 0, lastRecord: null },
          ])
        )
      );
      await user.click(backToMyVehicles());
      const link = await screen.findByRole("link", {
        name: vehicleLink("A 123 BCD", "Sin services"),
      });
      expect(link).toHaveAttribute("href", "/vehiculos/80");
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(items.at(-1)).toContainElement(link);
    });

    it("should open Agregar vehículo after deleting one of 20 vehicles (escenario 8)", async () => {
      const full = createMockFullVehicleList();
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(full)));
      serveVehicles([{ id: 1, plate: full[0]!.plate, records: [] }]);
      renderApp(["/", "/vehiculos/1"]);
      await findHeading(full[0]!.plate);
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(full.slice(1))));
      const user = userEvent.setup();
      await deleteOpenVehicle(user);
      await findHeading(myVehicles);
      await user.click(await screen.findByRole("button", { name: "Agregar vehículo" }));
      expect(await findWindow("Agregar vehículo")).toBeInTheDocument();
    });

    it("should keep the first vehicle first and at the same address after correcting its plate (escenario 3)", async () => {
      serveVehicles([createMockVehicle()]);
      mockedService.updatePlate.mockResolvedValue(apiOk({ id: 42, plate: "AC 456 DE" }));
      renderApp(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Corregir patente" }));
      const input = await screen.findByLabelText("Patente");
      await user.clear(input);
      await user.type(input, "AC 456 DE");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await findHeading("AC 456 DE")).toBeInTheDocument();
      mockedService.getMe.mockResolvedValue(
        apiOk(
          createMockMe([
            {
              id: 42,
              plate: "AC 456 DE",
              recordCount: 3,
              lastRecord: { date: "2026-03-15", km: 45000 },
            },
            ...createMockMe().vehicles.slice(1),
          ])
        )
      );
      await user.click(backToMyVehicles());
      const link = await screen.findByRole("link", {
        name: vehicleLink("AC 456 DE", "3 services"),
      });
      expect(link).toHaveAttribute("href", "/vehiculos/42");
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(items[0]).toContainElement(link);
    });
  });

  describe("pages of a vehicle (US1)", () => {
    const vehicle37: Vehicle = { id: 42, plate: "AB 123 CD", records: createMockRecords37() };

    beforeEach(() => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      serveVehicles([vehicle37]);
    });

    const waitForPage = async (status: string): Promise<void> => {
      await waitFor(() => {
        expect(document.querySelector(".paged-list__content[aria-busy]")).toBeNull();
        expect(screen.getByText(status)).toBeInTheDocument();
      });
    };

    const goToPage3 = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
      await user.click(screen.getByRole("button", { name: "Página siguiente" }));
      await waitForPage("Página 2 de 4");
      await user.click(screen.getByRole("button", { name: "Página siguiente" }));
      await waitForPage("Página 3 de 4");
    };

    const firstKm = (): string | null | undefined =>
      within(screen.getByRole("list"))
        .getAllByRole("listitem")[0]
        ?.querySelector(".service-record-item__km")?.textContent;

    it("should stay on page 3 without asking again after Corregir patente and a cancelled delete (escenario 8, RN4)", async () => {
      renderWithNavigator(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await goToPage3(user);
      const calls = mockedService.searchRecords.mock.calls.length;
      await user.click(screen.getByRole("button", { name: "Corregir patente" }));
      await findWindow("Corregir patente");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      await user.click(screen.getAllByRole("button", { name: /^Eliminar service del / })[0]!);
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Cancelar" })
      );
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.getByText("Página 3 de 4")).toBeInTheDocument();
      expect(firstKm()).toBe("85.000 km");
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(calls);
    });

    it("should show Mis vehículos with Atrás from page 3, and ask for page 1 when entering again (RN4, CL8, escenario 10)", async () => {
      renderWithNavigator(["/"]);
      const user = userEvent.setup();
      await user.click(
        await screen.findByRole("link", { name: vehicleLink("AB 123 CD", "3 services") })
      );
      await findHeading("AB 123 CD");
      await goToPage3(user);
      await user.click(screen.getByRole("button", { name: "volver" }));
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      await user.click(
        await screen.findByRole("link", { name: vehicleLink("AB 123 CD", "3 services") })
      );
      await findHeading("AB 123 CD");
      await waitForPage("Página 1 de 4");
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, FIRST_VIEW);
      expect(firstKm()).toBe("185.000 km");
    });

    const pagesAsked = (): number[] =>
      mockedService.searchRecords.mock.calls.map(([, view]) => view.page);

    it("should show page 3 when the app mounts at the address of page 3, also with StrictMode (F5, CA11)", async () => {
      renderAppStrict(["/", "/vehiculos/42?pagina=3"]);
      await findHeading("AB 123 CD");
      await waitForPage("Página 3 de 4");
      expect(firstKm()).toBe("85.000 km");
      expect(pagesAsked()).not.toContain(1);
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 3,
        query: "",
        year: null,
      });
      expect(currentAddress()).toBe("/vehiculos/42?pagina=3");
    });

    it("should write the page of the vehicle in the address, so a copy of it opens the same page", async () => {
      renderWithNavigator(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await goToPage3(user);
      const address = currentAddress();
      expect(address).toBe("/vehiculos/42?pagina=3");
      cleanup();
      mockedService.searchRecords.mockClear();
      renderAppStrict(["/", address!]);
      await findHeading("AB 123 CD");
      await waitForPage("Página 3 de 4");
      expect(pagesAsked()).not.toContain(1);
    });

    it("should show page 1 without filters when mounting again after a search, which is never in the address (FR-015)", async () => {
      renderWithNavigator(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await goToPage3(user);
      await user.type(screen.getByLabelText("Buscar en los services"), "aceite");
      await waitForPage("Página 1 de 2");
      await waitFor(() => {
        expect(currentAddress()).toBe("/vehiculos/42");
      });
      const address = currentAddress();
      cleanup();
      mockedService.searchRecords.mockClear();
      renderAppStrict(["/", address!]);
      await findHeading("AB 123 CD");
      await waitForPage("Página 1 de 4");
      expect(screen.getByLabelText("Buscar en los services")).toHaveValue("");
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, FIRST_VIEW);
    });

    it("should open the window of a service outside page 1 with its data, over page 1, when the address has no page (CL13)", async () => {
      renderApp(["/", "/vehiculos/42", "/vehiculos/42/services/7/editar"]);
      const window = await findWindow("Editar service");
      expect(mockedService.getRecord).toHaveBeenCalledWith(42, 7);
      expect(within(window).getByLabelText("Fecha")).toHaveValue("10/07/2016");
      expect(within(window).getByLabelText("Kilometraje")).toHaveValue("35.000");
      expect(within(window).getByLabelText("Qué se hizo")).toHaveValue("Service 7");
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, FIRST_VIEW);
    });
  });

  describe("pages of Mis vehículos (US3)", () => {
    const waitForList = async (status: string | null): Promise<void> => {
      await waitFor(() => {
        expect(document.querySelector(".skeleton-list")).toBeNull();
        expect(screen.getByRole("heading", { level: 1, name: myVehicles })).toBeInTheDocument();
        if (status) expect(screen.getByText(status)).toBeInTheDocument();
        else expect(screen.queryByText(/^Página/)).not.toBeInTheDocument();
      });
    };

    const plates = (): string[] =>
      within(screen.getByRole("list"))
        .getAllByRole("listitem")
        .map((item) => item.querySelector(".plate")?.textContent ?? "");

    const openPage2 = async (
      count: number,
      entries: string[] = ["/"]
    ): Promise<ReturnType<typeof userEvent.setup>> => {
      serveAccount(createMockVehicleSummaryList(count));
      renderWithNavigator(entries);
      await waitForList("Página 1 de 2");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Página siguiente" }));
      await waitForList("Página 2 de 2");
      return user;
    };

    it("should open the vehicle 13 with Vehículo agregado. and show Página 1 de 2 with Mis vehículos (CA4, RN5)", async () => {
      serveAccount(createMockVehicleSummaryList(12));
      renderApp(["/"]);
      await waitForList(null);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      await user.type(await screen.findByLabelText("Patente"), "AB 123 CD");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      expect(await screen.findByText("Vehículo agregado.")).toBeInTheDocument();
      await user.click(backToMyVehicles());
      await waitForList("Página 1 de 2");
      expect(mockedService.getMe).toHaveBeenLastCalledWith();
      expect(plates()[0]).toBe("AA 001 AA");
    });

    it("should show page 1 after entering a vehicle of page 2 and going back with Mis vehículos (escenario 6)", async () => {
      const user = await openPage2(20);
      await user.click(screen.getByRole("link", { name: /^AA 015 AA/ }));
      expect(await findHeading("AA 015 AA")).toBeInTheDocument();
      await user.click(backToMyVehicles());
      await waitForList("Página 1 de 2");
      expect(plates()).toHaveLength(12);
      expect(plates()[0]).toBe("AA 001 AA");
    });

    it("should show page 1 with Vehículo eliminado. after deleting a vehicle of page 2 (escenario 7)", async () => {
      const user = await openPage2(20);
      await user.click(screen.getByRole("link", { name: /^AA 015 AA/ }));
      await findHeading("AA 015 AA");
      await user.click(screen.getByRole("button", { name: "Eliminar vehículo" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar vehículo" })
      );
      await waitForList("Página 1 de 2");
      expect(await screen.findByText("Vehículo eliminado.")).toBeInTheDocument();
      expect(plates()[0]).toBe("AA 001 AA");
      expect(mockedService.deleteVehicle).toHaveBeenCalledWith(15);
    });

    it("should stay on page 2 without asking again after Agregar vehículo is closed (RN4)", async () => {
      const user = await openPage2(13);
      const calls = mockedService.getMe.mock.calls.length;
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      await findWindow("Agregar vehículo");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
      expect(plates()).toEqual(["AA 013 AA"]);
      expect(mockedService.getMe).toHaveBeenCalledTimes(calls);
    });

    it("should write the page of Mis vehículos in the address", async () => {
      await openPage2(13);
      expect(currentAddress()).toBe("/?pagina=2");
    });

    it("should show page 2 when the app mounts at /?pagina=2, also with StrictMode (F5)", async () => {
      serveAccount(createMockVehicleSummaryList(13));
      renderAppStrict(["/?pagina=2"]);
      await waitForList("Página 2 de 2");
      expect(plates()).toEqual(["AA 013 AA"]);
      expect(mockedService.getMe).toHaveBeenLastCalledWith(2);
      expect(currentAddress()).toBe("/?pagina=2");
    });

    it("should correct the address with the last page that exists (RN6)", async () => {
      serveAccount(createMockVehicleSummaryList(13));
      renderAppStrict(["/?pagina=5"]);
      await waitForList("Página 2 de 2");
      await waitFor(() => {
        expect(currentAddress()).toBe("/?pagina=2");
      });
    });

    it("should go back to page 2 of Mis vehículos with Atrás from a vehicle of page 2", async () => {
      const user = await openPage2(20);
      await user.click(screen.getByRole("link", { name: /^AA 015 AA/ }));
      expect(await findHeading("AA 015 AA")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "volver" }));
      await waitForList("Página 2 de 2");
      expect(plates()[0]).toBe("AA 013 AA");
      expect(currentAddress()).toBe("/?pagina=2");
    });

    it("should show the page of an address that changes from outside, and page 1 again with Atrás", async () => {
      serveAccount(createMockVehicleSummaryList(13));
      renderWithNavigator(["/"], ["/?pagina=2"]);
      await waitForList("Página 1 de 2");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "ir a /?pagina=2" }));
      await waitForList("Página 2 de 2");
      expect(plates()).toEqual(["AA 013 AA"]);
      expect(mockedService.getMe).toHaveBeenLastCalledWith(2);
      await user.click(screen.getByRole("button", { name: "volver" }));
      await waitForList("Página 1 de 2");
      expect(plates()[0]).toBe("AA 001 AA");
      expect(currentAddress()).toBe("/");
    });

    it("should keep the page in the address of Agregar vehículo", async () => {
      const user = await openPage2(13);
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      await findWindow("Agregar vehículo");
      expect(currentAddress()).toBe("/vehiculos/nuevo?pagina=2");
    });

    it("should show page 1 of Mis vehículos when mounting the app again at / after entering a vehicle of page 2 (RN4)", async () => {
      const user = await openPage2(20);
      await user.click(screen.getByRole("link", { name: /^AA 015 AA/ }));
      expect(await findHeading("AA 015 AA")).toBeInTheDocument();
      cleanup();
      mockedService.getMe.mockClear();
      renderApp(["/"]);
      await waitForList("Página 1 de 2");
      expect(mockedService.getMe).toHaveBeenCalledWith();
    });

    it("should not add entries to the history when the page changes (RN4, CL8)", async () => {
      const user = await openPage2(13, ["/vehiculos/1", "/"]);
      await user.click(screen.getByRole("button", { name: "volver" }));
      expect(await findHeading("AA 001 AA")).toBeInTheDocument();
    });

    it("should draw the same paginator in both screens (CA14)", async () => {
      serveAccount(createMockVehicleSummaryList(13));
      serveVehicles([{ id: 42, plate: "AB 123 CD", records: createMockRecords37() }]);
      renderWithNavigator(["/"], ["/vehiculos/42"]);
      await waitForList("Página 1 de 2");
      const listPaginator = document.querySelector(".paginator")?.outerHTML;
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "ir a /vehiculos/42" }));
      await findHeading("AB 123 CD");
      await waitFor(() => {
        expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
      });
      const recordsPaginator = document.querySelector(".paginator")?.outerHTML;
      expect(listPaginator).toBeDefined();
      expect(recordsPaginator?.replace("Página 1 de 4", "Página 1 de 2")).toBe(listPaginator);
    });
  });

  describe("Mi perfil", () => {
    const PROFILE = { email: "ana@mail.com", pendingEmail: null };

    const profileReady = (): void => {
      mockedAccounts.getProfile.mockResolvedValue(apiOk(PROFILE));
    };

    const waitForProfile = async (): Promise<void> => {
      await findHeading("Mi perfil");
      await screen.findByRole("region", { name: "Email" });
    };

    it("should show the header, Mis vehículos, the title and the gray blocks while the session loads, and then Mi perfil (CA11)", async () => {
      const pendingMe = deferred<ApiResult<Me>>();
      mockedService.getMe.mockReturnValueOnce(pendingMe.promise);
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      profileReady();
      renderAppStrict(["/perfil"]);

      expect(screen.getByRole("link", { name: "Guantera" })).toBeInTheDocument();
      const main = screen.getByRole("main");
      expect(main).toHaveClass("screen", "profile-page");
      expect(within(main).getByRole("link", { name: /Mis vehículos/ })).toBeInTheDocument();
      expect(
        within(main).getByRole("heading", { level: 1, name: "Mi perfil" })
      ).toBeInTheDocument();
      expect(main.querySelector(".profile-skeleton")).not.toBeNull();

      pendingMe.resolve(apiOk(createMockMe()));

      await waitForProfile();
      expect(
        within(screen.getByRole("region", { name: "Email" })).getByText("ana@mail.com")
      ).toBeInTheDocument();
    });

    it.each([["/perfil"], ["/?pagina=2", "/perfil"]])(
      "should reach page 1 of Mis vehículos with one tap on Mis vehículos, asking for it again (CA12)",
      async (...entries) => {
        serveAccount(createMockVehicleSummaryList(13));
        profileReady();
        renderAppStrict(entries);
        await waitForProfile();
        const calls = mockedService.getMe.mock.calls.length;
        const user = userEvent.setup();

        await user.click(
          within(screen.getByRole("main")).getByRole("link", { name: /Mis vehículos/ })
        );

        await waitFor(() => {
          expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
        });
        expect(currentAddress()).toBe("/");
        expect(mockedService.getMe.mock.calls.length).toBeGreaterThan(calls);
      }
    );

    it("should take #/eliminar-cuenta to Mis vehículos with a session (CL24)", async () => {
      signedIn();
      renderAppStrict(["/eliminar-cuenta"]);

      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      await waitFor(() => {
        expect(currentAddress()).toBe("/");
      });
    });

    it("should go to Iniciá sesión without a session, and to Mis vehículos after logging in (CL26)", async () => {
      let loggedIn = false;
      mockedService.getMe.mockImplementation(() =>
        Promise.resolve(
          loggedIn ? apiOk(createMockMe()) : apiHttpError<Me>(401, { code: "noSession" })
        )
      );
      mockedAccounts.login.mockImplementation(() => {
        loggedIn = true;
        return Promise.resolve(apiOk({ email: "ana@mail.com" }));
      });
      profileReady();
      renderAppStrict(["/perfil"]);
      await findHeading("Iniciá sesión");
      const user = userEvent.setup();

      await user.type(screen.getByLabelText("Email"), "ana@mail.com");
      await user.type(screen.getByLabelText("Contraseña"), "auto1234");
      await user.click(screen.getByRole("button", { name: "Entrar" }));

      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(currentAddress()).toBe("/");
    });

    describe("Eliminar cuenta", () => {
      const openDeleteWindow = async (): Promise<ReturnType<typeof userEvent.setup>> => {
        signedIn();
        profileReady();
        renderWithNavigator(["/", "/perfil"]);
        await waitForProfile();
        const user = userEvent.setup();
        await user.click(screen.getByRole("link", { name: "Eliminar cuenta" }));
        await findWindow("Eliminar tu cuenta");
        return user;
      };

      const expectBackOnProfile = async (): Promise<void> => {
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });
        expect(currentAddress()).toBe("/perfil");
        expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Eliminar cuenta" })).toHaveFocus();
      };

      it("should open the window over Mi perfil at #/perfil/eliminar-cuenta", async () => {
        await openDeleteWindow();
        expect(currentAddress()).toBe("/perfil/eliminar-cuenta");
        expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
      });

      it("should close with Cancelar and give the focus back to Eliminar cuenta (CA28)", async () => {
        const user = await openDeleteWindow();
        await user.click(screen.getByRole("button", { name: "Cancelar" }));
        await expectBackOnProfile();
      });

      it("should close with Escape and give the focus back to Eliminar cuenta (CA28)", async () => {
        await openDeleteWindow();
        fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
        await expectBackOnProfile();
        expect(mockedAccounts.deleteAccount).not.toHaveBeenCalled();
      });

      it("should close with Atrás and stay in Mi perfil without asking again", async () => {
        const user = await openDeleteWindow();
        const calls = mockedAccounts.getProfile.mock.calls.length;
        await user.click(screen.getByRole("button", { name: "volver" }));
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });
        expect(currentAddress()).toBe("/perfil");
        expect(mockedAccounts.getProfile).toHaveBeenCalledTimes(calls);
      });

      it("should go to Iniciá sesión with Tu cuenta fue eliminada. with the password (CA25)", async () => {
        mockedAccounts.deleteAccount.mockResolvedValue(apiOk(null, 204));
        const user = await openDeleteWindow();
        await user.type(
          within(screen.getByRole("dialog")).getByLabelText("Contraseña"),
          "auto1234"
        );
        await user.click(
          within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar cuenta" })
        );
        expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
        expect(screen.getByText("Tu cuenta fue eliminada.")).toBeInTheDocument();
      });

      it("should open the window again over Mi perfil, with the field empty, when the app mounts there (F5)", async () => {
        signedIn();
        profileReady();
        renderAppStrict(["/perfil/eliminar-cuenta"]);
        await findWindow("Eliminar tu cuenta");
        await screen.findByRole("region", { name: "Email" });
        expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
        expect(within(screen.getByRole("dialog")).getByLabelText("Contraseña")).toHaveValue("");
      });
    });

    describe("Cambiar contraseña", () => {
      const PENDING = { email: "ana@mail.com", pendingEmail: "ana.perez@mail.com" };

      const openPasswordWindow = async (): Promise<ReturnType<typeof userEvent.setup>> => {
        signedIn();
        mockedAccounts.getProfile.mockResolvedValue(apiOk(PENDING));
        renderWithNavigator(["/", "/perfil"]);
        await waitForProfile();
        const user = userEvent.setup();
        await user.click(screen.getByRole("link", { name: "Cambiar contraseña" }));
        await findWindow("Cambiar contraseña");
        return user;
      };

      it("should open #/perfil/contrasena over Mi perfil", async () => {
        await openPasswordWindow();
        expect(currentAddress()).toBe("/perfil/contrasena");
        expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
      });

      it("should open it again with empty fields when the app mounts there (CL19)", async () => {
        signedIn();
        profileReady();
        renderAppStrict(["/perfil/contrasena"]);
        const window = await findWindow("Cambiar contraseña");
        await screen.findByRole("region", { name: "Email" });
        expect(within(window).getByLabelText("Contraseña actual")).toHaveValue("");
        expect(within(window).getByLabelText("Contraseña nueva")).toHaveValue("");
      });

      it("should close with Atrás and stay in Mi perfil (CA28)", async () => {
        const user = await openPasswordWindow();
        await user.click(screen.getByRole("button", { name: "volver" }));
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });
        expect(currentAddress()).toBe("/perfil");
      });

      it("should leave the notice of the pending email empty after saving (CL5)", async () => {
        mockedAccounts.changePassword.mockResolvedValue(apiOk(null, 204));
        const user = await openPasswordWindow();
        const window = screen.getByRole("dialog");
        await user.type(within(window).getByLabelText("Contraseña actual"), "auto1234");
        await user.type(within(window).getByLabelText("Contraseña nueva"), "moto5678");
        await user.click(within(window).getByRole("button", { name: "Guardar" }));
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });
        expect(
          within(screen.getByRole("region", { name: "Email" })).getByRole("status")
        ).toBeEmptyDOMElement();
        expect(await screen.findByText("Contraseña actualizada.")).toBeInTheDocument();
      });
    });

    describe("Cambiar email", () => {
      const openEmailWindow = async (): Promise<ReturnType<typeof userEvent.setup>> => {
        signedIn();
        profileReady();
        renderWithNavigator(["/", "/perfil"]);
        await waitForProfile();
        const user = userEvent.setup();
        await user.click(screen.getByRole("link", { name: "Cambiar email" }));
        await findWindow("Cambiar email");
        return user;
      };

      it("should open #/perfil/email over Mi perfil", async () => {
        await openEmailWindow();
        expect(currentAddress()).toBe("/perfil/email");
        expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
      });

      it("should open it again with empty fields when the app mounts there (CL19)", async () => {
        signedIn();
        profileReady();
        renderAppStrict(["/perfil/email"]);
        const window = await findWindow("Cambiar email");
        await screen.findByRole("region", { name: "Email" });
        expect(within(window).getByLabelText("Email nuevo")).toHaveValue("");
        expect(within(window).getByLabelText("Contraseña actual")).toHaveValue("");
      });

      it("should close with Atrás and stay in Mi perfil (CA28)", async () => {
        const user = await openEmailWindow();
        await user.click(screen.getByRole("button", { name: "volver" }));
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });
        expect(currentAddress()).toBe("/perfil");
      });
    });

    describe("the link of the email change", () => {
      const LINK = "/confirmar-nuevo-email/9MM9_hU-g1JCED4h8TLdG9cGyRvmI0RXZtvF2y0ud0c";

      it("should show the screen without a session, and Continuar goes to Iniciá sesión (CL3)", async () => {
        mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
        mockedAccounts.confirmEmailChange.mockResolvedValue(apiOk({ email: "ana.perez@mail.com" }));
        renderAppStrict([LINK]);

        expect(await findHeading("Email actualizado")).toBeInTheDocument();
        expect(currentAddress()).toBe(LINK);
        const user = userEvent.setup();
        await user.click(screen.getByRole("link", { name: "Continuar" }));

        expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
      });

      it("should go to Mi perfil with the session of the account, which asks again and shows the new email, also in the menu (escenario 9)", async () => {
        signedIn();
        mockedAccounts.confirmEmailChange.mockResolvedValue(apiOk({ email: "ana.perez@mail.com" }));
        mockedAccounts.getProfile.mockResolvedValue(
          apiOk({ email: "ana.perez@mail.com", pendingEmail: null })
        );
        renderAppStrict([LINK]);
        await findHeading("Email actualizado");
        const user = userEvent.setup();

        await user.click(screen.getByRole("link", { name: "Continuar" }));

        await waitForProfile();
        expect(currentAddress()).toBe("/perfil");
        expect(mockedAccounts.getProfile).toHaveBeenCalled();
        expect(
          within(screen.getByRole("region", { name: "Email" })).getByText("ana.perez@mail.com")
        ).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Menú de la cuenta" }));
        expect(await screen.findByRole("menu", { name: "ana.perez@mail.com" })).toBeInTheDocument();
      });

      it("should show the Mi perfil of the session of another account, with its email (CL15)", async () => {
        mockedService.getMe.mockResolvedValue(apiOk({ ...createMockMe(), email: "beto@mail.com" }));
        mockedAccounts.confirmEmailChange.mockResolvedValue(apiOk({ email: "ana.perez@mail.com" }));
        mockedAccounts.getProfile.mockResolvedValue(
          apiOk({ email: "beto@mail.com", pendingEmail: null })
        );
        renderAppStrict([LINK]);
        await findHeading("Email actualizado");
        const user = userEvent.setup();

        await user.click(screen.getByRole("link", { name: "Continuar" }));

        await waitForProfile();
        const card = screen.getByRole("region", { name: "Email" });
        expect(within(card).getByText("beto@mail.com")).toBeInTheDocument();
        expect(screen.queryByText("ana.perez@mail.com")).not.toBeInTheDocument();
      });
    });

    describe("two devices and bad connection", () => {
      const SESSION_CLOSED = "Tu sesión se cerró. Iniciá sesión de nuevo.";
      const SAVE_ERROR = "No se pudo guardar. Revisá tu conexión e intentá de nuevo.";

      const openProfile = async (): Promise<ReturnType<typeof userEvent.setup>> => {
        signedIn();
        profileReady();
        renderAppStrict(["/perfil"]);
        await waitForProfile();
        return userEvent.setup();
      };

      const openWindow = async (
        user: ReturnType<typeof userEvent.setup>,
        link: string,
        title: string
      ): Promise<HTMLElement> => {
        await user.click(screen.getByRole("link", { name: link }));
        return findWindow(title);
      };

      const sendEmailChange = async (
        user: ReturnType<typeof userEvent.setup>
      ): Promise<HTMLElement> => {
        const window = await openWindow(user, "Cambiar email", "Cambiar email");
        await user.type(within(window).getByLabelText("Email nuevo"), "ana.perez@mail.com");
        await user.type(within(window).getByLabelText("Contraseña actual"), "auto1234");
        await user.click(within(window).getByRole("button", { name: "Enviar enlace" }));
        return window;
      };

      const savePassword = async (
        user: ReturnType<typeof userEvent.setup>
      ): Promise<HTMLElement> => {
        const window = await openWindow(user, "Cambiar contraseña", "Cambiar contraseña");
        await user.type(within(window).getByLabelText("Contraseña actual"), "auto1234");
        await user.type(within(window).getByLabelText("Contraseña nueva"), "moto5678");
        await user.click(within(window).getByRole("button", { name: "Guardar" }));
        return window;
      };

      const deleteAccount = async (
        user: ReturnType<typeof userEvent.setup>
      ): Promise<HTMLElement> => {
        const window = await openWindow(user, "Eliminar cuenta", "Eliminar tu cuenta");
        await user.type(within(window).getByLabelText("Contraseña"), "auto1234");
        await user.click(within(window).getByRole("button", { name: "Eliminar cuenta" }));
        return window;
      };

      const expectSessionClosed = async (): Promise<void> => {
        expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
        expect(screen.getByText(SESSION_CLOSED)).toBeInTheDocument();
      };

      describe("with the session closed from another device (CL20, escenario 1)", () => {
        it("should go to Iniciá sesión from Enviar enlace", async () => {
          mockedAccounts.requestEmailChange.mockResolvedValue(
            apiHttpError(401, { code: "sessionClosed" })
          );
          await sendEmailChange(await openProfile());
          await expectSessionClosed();
        });

        it("should go to Iniciá sesión from Guardar of the password, without Contraseña actualizada. (CL28, escenario 5)", async () => {
          mockedAccounts.changePassword.mockResolvedValue(
            apiHttpError(401, { code: "sessionClosed" })
          );
          await savePassword(await openProfile());
          await expectSessionClosed();
          expect(screen.queryByText("Contraseña actualizada.")).not.toBeInTheDocument();
        });

        it("should go to Iniciá sesión from Eliminar cuenta", async () => {
          mockedAccounts.deleteAccount.mockResolvedValue(
            apiHttpError(401, { code: "sessionClosed" })
          );
          await deleteAccount(await openProfile());
          await expectSessionClosed();
        });

        it("should go to Iniciá sesión from Reintentar of Mi perfil", async () => {
          signedIn();
          mockedAccounts.getProfile.mockResolvedValue(apiNetworkError());
          renderAppStrict(["/perfil"]);
          const retry = await screen.findByRole("button", { name: "Reintentar" });
          mockedAccounts.getProfile.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
          const user = userEvent.setup();

          await user.click(retry);

          await expectSessionClosed();
        });
      });

      it("should show the email changed from another device in the screen and in the menu, with the session open (escenario 2, RN7)", async () => {
        signedIn();
        mockedAccounts.getProfile.mockResolvedValue(
          apiOk({ email: "ana.perez@mail.com", pendingEmail: null })
        );
        renderAppStrict(["/"]);
        await findHeading(myVehicles);
        const user = userEvent.setup();
        await user.click(screen.getByRole("button", { name: "Menú de la cuenta" }));
        expect(await screen.findByRole("menu", { name: "ana@mail.com" })).toBeInTheDocument();

        await user.click(screen.getByRole("menuitem", { name: "Mi perfil" }));

        await waitForProfile();
        expect(
          within(screen.getByRole("region", { name: "Email" })).getByText("ana.perez@mail.com")
        ).toBeInTheDocument();
        await user.click(screen.getByRole("button", { name: "Menú de la cuenta" }));
        expect(await screen.findByRole("menu", { name: "ana.perez@mail.com" })).toBeInTheDocument();
        expect(
          screen.queryByRole("heading", { level: 1, name: "Iniciá sesión" })
        ).not.toBeInTheDocument();
      });

      it("should show No se pudo guardar… and keep what was written in both windows without connection (escenario 3, CL8)", async () => {
        mockedAccounts.requestEmailChange.mockResolvedValue(apiNetworkError());
        mockedAccounts.changePassword.mockResolvedValue(apiNetworkError());
        const user = await openProfile();

        const emailWindow = await sendEmailChange(user);
        expect(await within(emailWindow).findByRole("alert")).toHaveTextContent(SAVE_ERROR);
        expect(within(emailWindow).getByLabelText("Email nuevo")).toHaveValue("ana.perez@mail.com");
        expect(within(emailWindow).getByLabelText("Contraseña actual")).toHaveValue("auto1234");
        await user.click(within(emailWindow).getByRole("button", { name: "Cancelar" }));
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });

        const passwordWindow = await savePassword(user);
        expect(await within(passwordWindow).findByRole("alert")).toHaveTextContent(SAVE_ERROR);
        expect(within(passwordWindow).getByLabelText("Contraseña actual")).toHaveValue("auto1234");
        expect(within(passwordWindow).getByLabelText("Contraseña nueva")).toHaveValue("moto5678");
      });

      it("should not show any notice in Mi perfil with the SMTP down and no pending change (escenario 7, CL30)", async () => {
        mockedAccounts.requestEmailChange.mockResolvedValue(
          apiHttpError(503, { code: "emailUnavailable" })
        );
        const user = await openProfile();

        const window = await sendEmailChange(user);

        expect(await within(window).findByRole("alert")).toHaveTextContent(SAVE_ERROR);
        await user.click(within(window).getByRole("button", { name: "Cancelar" }));
        await waitFor(() => {
          expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        });
        expect(
          within(screen.getByRole("region", { name: "Email" })).getByRole("status")
        ).toBeEmptyDOMElement();
      });
    });

    it("should show No se pudo cargar. with Reintentar when Mi perfil is chosen without connection (escenario 10)", async () => {
      signedIn();
      mockedAccounts.getProfile.mockResolvedValue(apiNetworkError());
      renderAppStrict(["/"]);
      await findHeading(myVehicles);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Menú de la cuenta" }));
      await user.click(await screen.findByRole("menuitem", { name: "Mi perfil" }));

      expect(await screen.findByText("No se pudo cargar.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
    });
  });

  describe("account menu", () => {
    const history: { navigate: NavigateFunction | null } = { navigate: null };

    const HistoryControl = (): null => {
      history.navigate = useNavigate();
      return null;
    };

    const renderMenuApp = (entries: string[]): ReturnType<typeof userEvent.setup> => {
      renderAppStrict(entries, <HistoryControl />);
      return userEvent.setup();
    };

    const goBack = async (): Promise<void> => {
      await act(async () => {
        await history.navigate?.(-1);
      });
    };

    const menuButton = (): HTMLElement => screen.getByRole("button", { name: "Menú de la cuenta" });

    const openMenu = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
      await user.click(menuButton());
      await waitFor(() => {
        expect(screen.getByRole("menuitem", { name: "Mi perfil" })).toHaveFocus();
      });
    };

    const expectClosed = async (): Promise<void> => {
      await waitFor(() => {
        expect(menuButton()).toHaveAttribute("aria-expanded", "false");
      });
    };

    const settle = async (): Promise<void> => {
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
      });
    };

    afterEach(() => {
      history.navigate = null;
    });

    it("should add a step: Atrás closes it on the same screen, and the next Atrás leaves (CA4, CL10)", async () => {
      signedIn();
      const user = renderMenuApp(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      await openMenu(user);

      await goBack();

      await expectClosed();
      expect(currentAddress()).toBe("/vehiculos/42");
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      await goBack();
      expect(await findHeading(myVehicles)).toBeInTheDocument();
    });

    it("should not ask for anything nor show Cargando… when it opens in Mis vehículos (CA26, FR-013)", async () => {
      signedIn();
      const user = renderMenuApp(["/"]);
      await findHeading(myVehicles);
      await settle();
      jest.clearAllMocks();

      await openMenu(user);
      await settle();

      expect(mockedService.getMe).not.toHaveBeenCalled();
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
      expect(mockedAccounts.getProfile).not.toHaveBeenCalled();
      expect(screen.queryByText("Cargando…")).not.toBeInTheDocument();
      expect(screen.getByText("ana@mail.com")).toBeVisible();
    });

    it.each([
      [
        "Escape",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          await user.keyboard("{Escape}");
        },
      ],
      [
        "the button",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          await user.click(menuButton());
        },
      ],
      [
        "Tab",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          await user.tab();
        },
      ],
      [
        "an empty place",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          await user.click(screen.getByRole("main"));
        },
      ],
    ])(
      "should take the step out when it closes with %s: a single Atrás leaves",
      async (_way, close) => {
        signedIn();
        const user = renderMenuApp(["/", "/vehiculos/42"]);
        await findHeading("AB 123 CD");
        await openMenu(user);

        await close(user);

        await expectClosed();
        await settle();
        expect(currentAddress()).toBe("/vehiculos/42");
        await goBack();
        expect(await findHeading(myVehicles)).toBeInTheDocument();
      }
    );

    it("should take the step out and go to Iniciá sesión with Cerrar sesión (FR-003)", async () => {
      signedIn();
      mockedAccounts.logout.mockResolvedValue(apiOk(null, 204));
      const user = renderMenuApp(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      await openMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "Cerrar sesión" }));

      expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
      expect(mockedAccounts.logout).toHaveBeenCalledTimes(1);
    });

    describe("a single touch outside (CL7)", () => {
      it("should close the menu and open the vehicle with a touch on its card; Atrás goes back to Mis vehículos", async () => {
        signedIn();
        const user = renderMenuApp(["/"]);
        await findHeading(myVehicles);
        await openMenu(user);

        await user.click(screen.getByRole("link", { name: /^AB 123 CD/ }));

        expect(await findHeading("AB 123 CD")).toBeInTheDocument();
        await expectClosed();
        await goBack();
        expect(await findHeading(myVehicles)).toBeInTheDocument();
      });

      it("should go to Mis vehículos with a touch on Guantera in a vehicle; Atrás goes back to the vehicle", async () => {
        signedIn();
        const user = renderMenuApp(["/vehiculos/42"]);
        await findHeading("AB 123 CD");
        await openMenu(user);

        await user.click(screen.getByRole("link", { name: "Guantera" }));

        expect(await findHeading(myVehicles)).toBeInTheDocument();
        await goBack();
        expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      });

      it("should go to ?pagina=2 with a touch on Siguiente, without extra steps", async () => {
        serveAccount(createMockVehicleSummaryList(13));
        serveVehicles([createMockVehicle()]);
        const user = renderMenuApp(["/vehiculos/42", "/"]);
        await waitFor(() => {
          expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
        });
        await openMenu(user);

        await user.click(screen.getByRole("button", { name: "Página siguiente" }));

        await waitFor(() => {
          expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
        });
        expect(currentAddress()).toBe("/?pagina=2");
        await goBack();
        expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      });

      it("should close the menu and leave the focus in the search with a touch on it", async () => {
        signedIn();
        const user = renderMenuApp(["/vehiculos/42"]);
        await findHeading("AB 123 CD");
        await openMenu(user);

        await user.click(screen.getByLabelText("Buscar en los services"));

        await expectClosed();
        await settle();
        expect(screen.getByLabelText("Buscar en los services")).toHaveFocus();
        expect(currentAddress()).toBe("/vehiculos/42");
      });
    });

    it("should go to #/perfil with Mi perfil from page 2 of Mis vehículos, and Atrás goes back to /?pagina=2 (RN3)", async () => {
      serveAccount(createMockVehicleSummaryList(13));
      mockedAccounts.getProfile.mockResolvedValue(
        apiOk({ email: "ana@mail.com", pendingEmail: null })
      );
      const user = renderMenuApp(["/?pagina=2"]);
      await waitFor(() => {
        expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
      });
      await openMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "Mi perfil" }));

      expect(await findHeading("Mi perfil")).toBeInTheDocument();
      expect(currentAddress()).toBe("/perfil");
      await expectClosed();
      await goBack();
      await waitFor(() => {
        expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
      });
      expect(currentAddress()).toBe("/?pagina=2");
    });

    it("should only close with Mi perfil when it is already in #/perfil, without extra steps (CL25)", async () => {
      signedIn();
      mockedAccounts.getProfile.mockResolvedValue(
        apiOk({ email: "ana@mail.com", pendingEmail: null })
      );
      const user = renderMenuApp(["/", "/perfil"]);
      await findHeading("Mi perfil");
      await openMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "Mi perfil" }));

      await expectClosed();
      await settle();
      expect(currentAddress()).toBe("/perfil");
      await goBack();
      expect(await findHeading(myVehicles)).toBeInTheDocument();
    });

    it("should leave no extra steps when it opens and closes right away", async () => {
      signedIn();
      renderMenuApp(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");

      fireEvent.click(menuButton());
      fireEvent.click(menuButton());

      await expectClosed();
      await settle();
      expect(currentAddress()).toBe("/vehiculos/42");
      await goBack();
      expect(await findHeading(myVehicles)).toBeInTheDocument();
    });
  });

  describe("service card icon buttons", () => {
    const pencilName = "Editar service del 15/03/2026 a 45.000 km";
    const trashName = "Eliminar service del 15/03/2026 a 45.000 km";

    const hideFocusRing = (): void => {
      const original = Element.prototype.matches;
      jest.spyOn(Element.prototype, "matches").mockImplementation(function matches(
        this: Element,
        selector: string
      ): boolean {
        if (selector === ":focus-visible") return false;
        return original.call(this, selector);
      });
    };

    beforeEach(() => {
      signedIn();
      setMediaQuery(HOVER_QUERY, true);
    });

    it("should open Editar service with Enter and give the focus back to the pencil with its tooltip after Escape (CL10)", async () => {
      renderAppStrict(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      act(() => {
        screen.getByRole("button", { name: pencilName }).focus();
      });

      await user.keyboard("{Enter}");
      const dialog = await findWindow("Editar service");
      fireEvent(dialog, new Event("cancel", { cancelable: true }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });

      expect(screen.getByRole("button", { name: pencilName })).toHaveFocus();
      expect(document.querySelector(".tooltip")).toHaveTextContent(pencilName);
    });

    it("should give the focus back to the pencil without its tooltip after Cancelar with the mouse (CL10)", async () => {
      hideFocusRing();
      renderAppStrict(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: pencilName }));
      await findWindow("Editar service");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });

      expect(screen.getByRole("button", { name: pencilName })).toHaveFocus();
      expect(document.querySelector(".tooltip")).toBeNull();
    });

    it("should open the confirmation with the trash can and give it the focus back after Cancelar (CA9)", async () => {
      hideFocusRing();
      renderAppStrict(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: trashName }));
      const dialog = await screen.findByRole("dialog", { name: "¿Eliminar este service?" });
      await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });

      expect(screen.getByRole("button", { name: trashName })).toHaveFocus();
    });
  });

  describe("jest-axe with the icons (FR-007, FR-009, SC-002)", () => {
    const saveError = "No se pudo guardar. Revisá tu conexión e intentá de nuevo.";

    const vehicle37 = (): Vehicle => ({
      id: 42,
      plate: "AB 123 CD",
      records: createMockRecords37(),
    });

    const expectAccessible = async (container: HTMLElement): Promise<void> => {
      expectNoAnnouncedIcon(document.body);
      expectOnlyRn3IconButtons(document.body);
      expect(await axe(container)).toHaveNoViolations();
    };

    const deleteFirstRecord = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
      await user.click(screen.getAllByRole("button", { name: /^Eliminar service del / })[0]!);
      const dialog = await screen.findByRole("dialog", { name: "¿Eliminar este service?" });
      await user.click(within(dialog).getByRole("button", { name: "Eliminar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    };

    it("should pass in a vehicle with the filters, the paginator, a red message and a toast", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      serveVehicles([vehicle37()]);
      const { container } = renderAppStrict(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();

      await deleteFirstRecord(user);
      expect(await screen.findByText("Service eliminado.")).toBeInTheDocument();
      mockedService.deleteRecord.mockResolvedValueOnce(apiNetworkError());
      await deleteFirstRecord(user);

      expect(await screen.findByText(saveError)).toBeInTheDocument();
      expect(screen.getByText("Service eliminado.")).toBeInTheDocument();
      expect(screen.getByRole("searchbox", { name: "Buscar en los services" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Página siguiente" })).toBeInTheDocument();
      await expectAccessible(container);
    });

    it("should pass in a window with the X, a field error, the red message and the tooltip of the X", async () => {
      signedIn();
      setMediaQuery(HOVER_QUERY, true);
      const { container } = renderAppStrict([
        "/",
        "/vehiculos/42",
        "/vehiculos/42/patente/corregir",
      ]);
      const dialog = await findWindow("Corregir patente");
      const user = userEvent.setup();
      const input = within(dialog).getByLabelText("Patente");
      const close = within(dialog).getByRole("button", { name: "Cerrar" });

      await user.clear(input);
      await user.type(input, "XX");
      await user.click(within(dialog).getByRole("button", { name: "Guardar" }));
      expect(await within(dialog).findByText(/^La patente no es válida/)).toBeInTheDocument();
      act(() => {
        close.focus();
      });
      expect(document.querySelector(".tooltip")).toHaveTextContent("Cerrar");
      await expectAccessible(container);

      mockedService.updatePlate.mockResolvedValueOnce(apiNetworkError());
      await user.clear(input);
      await user.type(input, "AC 456 DE");
      await user.click(within(dialog).getByRole("button", { name: "Guardar" }));
      await waitFor(() => {
        expect(dialog.querySelector(".window__alert")).toHaveTextContent(saveError);
      });
      act(() => {
        close.focus();
      });
      expect(document.querySelector(".tooltip")).toHaveTextContent("Cerrar");
      await expectAccessible(container);
    });

    it.each([
      ["¿Eliminar este service?", /^Eliminar service del /],
      ["¿Eliminar AB 123 CD?", /^Eliminar vehículo$/],
    ])("should pass with the confirmation %s", async (title, opener) => {
      signedIn();
      const { container } = renderAppStrict(["/", "/vehiculos/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();

      await user.click(screen.getAllByRole("button", { name: opener })[0]!);

      expect(await screen.findByRole("dialog", { name: title })).toBeInTheDocument();
      await expectAccessible(container);
    });

    it("should pass in Mi perfil with the account menu open", async () => {
      signedIn();
      mockedAccounts.getProfile.mockResolvedValue(
        apiOk({ email: "ana@mail.com", pendingEmail: null })
      );
      const { container } = renderAppStrict(["/perfil"]);
      await findHeading("Mi perfil");
      await screen.findByRole("region", { name: "Email" });
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: "Menú de la cuenta" }));

      await waitFor(() => {
        expect(screen.getByRole("menuitem", { name: "Mi perfil" })).toHaveFocus();
      });
      await expectAccessible(container);
    });

    it("should pass in Iniciá sesión with Tu sesión se cerró… and Email o contraseña incorrectos.", async () => {
      mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
      mockedAccounts.login.mockResolvedValue(apiHttpError(401, { code: "invalidCredentials" }));
      const { container } = renderAppStrict(["/"]);
      expect(
        await screen.findByText("Tu sesión se cerró. Iniciá sesión de nuevo.")
      ).toBeInTheDocument();
      const user = userEvent.setup();

      await user.type(screen.getByLabelText("Email"), "ana@mail.com");
      await user.type(screen.getByLabelText("Contraseña"), "auto1234");
      await user.click(screen.getByRole("button", { name: "Entrar" }));

      expect(await screen.findByText("Email o contraseña incorrectos.")).toBeInTheDocument();
      expect(screen.getByText("Tu sesión se cerró. Iniciá sesión de nuevo.")).toBeInTheDocument();
      await expectAccessible(container);
    });
  });

  describe("an empty vehicle", () => {
    it("should show the empty message in the vehicle screen", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      serveVehicles([createMockEmptyVehicle()]);
      renderApp(["/vehiculos/42"]);
      expect(await screen.findByText("Todavía no cargaste ningún service.")).toBeInTheDocument();
    });
  });
});
