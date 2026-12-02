import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps } from "react-router";
import type { Vehicle } from "@/types/app";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { GuanteraRouter } from "@/router/GuanteraRouter";

import { AddressProbe } from "@tests/__mocks__/addressProbe.mock";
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
      await user.click(screen.getAllByRole("button", { name: "Editar" })[0]!);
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

    it.each([
      ["/vehiculos/nuevo", "Agregar vehículo"],
      ["/eliminar-cuenta", "Eliminar tu cuenta"],
    ])("should show Mis vehículos below the window at %s", async (path, title) => {
      renderApp([path]);
      expect(await findWindow(title)).toBeInTheDocument();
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
      ["Eliminar cuenta", "/", "Eliminar tu cuenta", myVehicles],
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
      const edit = screen.getAllByRole("button", { name: "Editar" })[1]!;
      await user.click(edit);
      await findWindow("Editar service");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.getAllByRole("button", { name: "Editar" })[1]).toHaveFocus();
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
      await user.click(screen.getAllByRole("button", { name: "Editar" })[0]!);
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
      await user.click(screen.getAllByRole("button", { name: "Editar" })[0]!);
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

    it("should keep the list below /eliminar-cuenta without asking again after Cancelar", async () => {
      renderApp(["/eliminar-cuenta"]);
      await findWindow("Eliminar tu cuenta");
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
      await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
      expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
    });

    it.each(["/vehiculos/42", "/vehiculos/42/patente/corregir", "/vehiculos/42/services/nuevo"])(
      "should show L1 without data when going back to %s after logging out",
      async (previous) => {
        signedIn();
        mockedAccounts.logout.mockResolvedValue(apiOk(null, 204));
        renderWithNavigator([previous, "/"]);
        const user = userEvent.setup();
        await user.click(await screen.findByRole("button", { name: "Cerrar sesión" }));
        await findHeading("Iniciá sesión");
        await user.click(screen.getByRole("button", { name: "volver" }));
        expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
        expect(screen.queryByText("AB 123 CD")).not.toBeInTheDocument();
        expect(screen.queryByText("45.200 km")).not.toBeInTheDocument();
      }
    );
  });

  describe("delete account", () => {
    it.each([
      ["without vehicles", createMockMe([])],
      ["with vehicles", createMockMe()],
    ])("should go from Mis vehículos %s to /eliminar-cuenta", async (_case, me) => {
      mockedService.getMe.mockResolvedValue(apiOk(me));
      renderApp(["/"]);
      await findHeading(myVehicles);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar cuenta" }));
      expect(await findWindow("Eliminar tu cuenta")).toBeInTheDocument();
    });

    it("should go from /eliminar-cuenta to L1 without a session", async () => {
      mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
      renderApp(["/eliminar-cuenta"]);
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
      if (notice) expect(screen.getByText(deletedElsewhere)).toHaveAttribute("role", "alert");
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
          await user.click(screen.getByRole("button", { name: "Eliminar" }));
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
      await user.click(screen.getByRole("button", { name: "Siguiente" }));
      await waitForPage("Página 2 de 4");
      await user.click(screen.getByRole("button", { name: "Siguiente" }));
      await waitForPage("Página 3 de 4");
    };

    const firstKm = (): string | null | undefined =>
      within(screen.getByRole("list")).getAllByRole("listitem")[0]?.querySelector('[id$="-km"]')
        ?.textContent;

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
      await user.click(screen.getAllByRole("button", { name: "Eliminar" })[0]!);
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
      await user.click(screen.getByRole("button", { name: "Siguiente" }));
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

    it("should stay on page 2 without asking again after Agregar vehículo and Eliminar tu cuenta are closed (RN4)", async () => {
      const user = await openPage2(13);
      const calls = mockedService.getMe.mock.calls.length;
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      await findWindow("Agregar vehículo");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      await user.click(screen.getByRole("button", { name: "Eliminar cuenta" }));
      await findWindow("Eliminar tu cuenta");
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

    it("should keep the page in the address of Agregar vehículo and Eliminar tu cuenta", async () => {
      const user = await openPage2(13);
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      await findWindow("Agregar vehículo");
      expect(currentAddress()).toBe("/vehiculos/nuevo?pagina=2");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      await user.click(screen.getByRole("button", { name: "Eliminar cuenta" }));
      await findWindow("Eliminar tu cuenta");
      expect(currentAddress()).toBe("/eliminar-cuenta?pagina=2");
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

  describe("an empty vehicle", () => {
    it("should show the empty message in the vehicle screen", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      serveVehicles([createMockEmptyVehicle()]);
      renderApp(["/vehiculos/42"]);
      expect(await screen.findByText("Todavía no cargaste ningún service.")).toBeInTheDocument();
    });
  });
});
