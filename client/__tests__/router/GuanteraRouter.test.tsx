import { act, cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps, NavigateFunction } from "react-router";
import type { ApiResult } from "@/types/api";
import type { Me, ServiceRecord, Vehicle } from "@/types/app";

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

const chooseVehicleAction = async (
  user: ReturnType<typeof userEvent.setup>,
  name: "Corregir patente" | "Eliminar vehículo"
): Promise<HTMLElement> => {
  await user.click(screen.getByRole("button", { name: /^Más acciones para / }));
  await waitFor(() => {
    expect(screen.getByRole("menuitem", { name: "Corregir patente" })).toHaveFocus();
  });
  await user.click(screen.getByRole("menuitem", { name }));
  return screen.findByRole("dialog");
};

const vehicleLink = (plate: string, count: string): RegExp =>
  new RegExp(`^${plate} ${count}( Último: .*)?$`);

const signedIn = (): void => {
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
  serveVehicles([
    createMockVehicle(),
    { id: 57, plate: "A 123 BCD", currentMileage: null, records: [] },
  ]);
};

const logoutFromMenu = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
  await user.click(await screen.findByRole("button", { name: "Menú de la cuenta" }));
  await user.click(await screen.findByRole("menuitem", { name: "Cerrar sesión" }));
};

const backToMyVehicles = (): HTMLElement =>
  screen.queryByRole("link", { name: "Mis vehículos" }) ??
  screen.getByRole("button", { name: "Mis vehículos" });

const notFoundTitle = "No encontramos lo que buscás.";

const signedInWith37 = (): void => {
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
  mockedAccounts.getProfile.mockResolvedValue(apiOk({ email: "ana@mail.com", pendingEmail: null }));
  serveVehicles([
    { id: 42, plate: "AB 123 CD", currentMileage: null, records: createMockRecords37() },
  ]);
};

const signedOut = (): void => {
  mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
};

const recordsByYear = (counts: [number, number][]): ServiceRecord[] =>
  counts
    .flatMap(([year, count]) => Array.from({ length: count }, (_, index) => ({ year, index })))
    .map(({ year, index }, position) => ({
      id: position + 1,
      date: `${String(year)}-${String((index % 12) + 1).padStart(2, "0")}-${String(Math.floor(index / 12) + 10)}`,
      km: (position + 1) * 1000,
      workDone: `Service ${String(position + 1)}`,
      costCents: null,
    }));

describe("GuanteraRouter", () => {
  describe("bug of T076 of v3 (FR-018, CL24)", () => {
    it("should reach Mis vehículos with a single tap after serviceNotFound", async () => {
      signedIn();
      mockedService.updateRecord.mockResolvedValue(apiHttpError(404, { code: "serviceNotFound" }));
      renderApp(["/vehicles"]);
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
      const editFirst = "/vehicles/42/services/1/edit";
      const editThird = "/vehicles/42/services/3/edit";
      const addRecord = "/vehicles/42/services/new";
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

    it("should show Mis vehículos below the window at /vehicles/new", async () => {
      renderApp(["/vehicles/new"]);
      expect(await findWindow("Agregar vehículo")).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1, name: myVehicles })).toBeInTheDocument();
      expect(await screen.findByRole("list")).toBeInTheDocument();
    });

    it("should not take vehicles/new as a vehicleId", async () => {
      renderApp(["/vehicles/new"]);
      await findWindow("Agregar vehículo");
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
    });

    it.each([
      ["/vehicles/42/services/new", "Agregar service"],
      ["/vehicles/42/services/3/edit", "Editar service"],
      ["/vehicles/42/edit", "Corregir patente"],
    ])("should show the vehicle below the window at %s", async (path, title) => {
      renderApp([path]);
      expect(await findWindow(title)).toBeInTheDocument();
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(1);
    });

    describe.each([
      ["Agregar vehículo", "/vehicles", "Agregar vehículo", myVehicles, "Agregar vehículo"],
      ["Agregar service", "/vehicles/42", "Agregar service", "AB 123 CD", "Agregar service"],
      [
        "Corregir patente",
        "/vehicles/42",
        "Corregir patente",
        "AB 123 CD",
        "Más acciones para AB 123 CD",
      ],
    ])("the window opened with %s", (opener, screenPath, title, screenTitle, focusName) => {
      const openWindow = async (): Promise<ReturnType<typeof userEvent.setup>> => {
        renderWithNavigator(["/vehicles", screenPath]);
        await findHeading(screenTitle);
        await screen.findAllByRole("button", { name: focusName });
        const user = userEvent.setup();
        if (opener === "Corregir patente") await chooseVehicleAction(user, opener);
        else await user.click(screen.getAllByRole("button", { name: opener })[0]!);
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
        await waitFor(() => {
          expect(screen.getAllByRole("button", { name: focusName })[0]).toHaveFocus();
        });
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
      renderApp(["/vehicles", "/vehicles/42"]);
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
      renderApp(["/vehicles", "/vehicles/42"]);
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
      renderWithNavigator(["/vehicles/42/edit"]);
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
      renderApp(["/vehicles", "/vehicles/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.click(screen.getByRole("button", { name: "Agregar service" }));
      await findWindow("Agregar service");
      await user.type(screen.getByLabelText("Kilometraje"), "50000");
      await user.type(screen.getByLabelText("Qué se hizo"), "Cambio de aceite");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByText("Service guardado.")).toBeInTheDocument();
      await chooseVehicleAction(user, "Eliminar vehículo");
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
      renderApp(["/vehicles", "/vehicles/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await user.click(screen.getAllByRole("button", { name: /^Editar service del / })[0]!);
      await findWindow("Editar service");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      const message = "Este service fue eliminado desde otro dispositivo.";
      expect(await screen.findByText(message)).toBeInTheDocument();
      await chooseVehicleAction(user, "Corregir patente");
      await findWindow("Corregir patente");
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
      expect(screen.queryByText(message)).not.toBeInTheDocument();
    });

    it("should take the fixed message away when tapping Descargar libreta", async () => {
      mockedService.updateRecord.mockResolvedValue(apiHttpError(404, { code: "serviceNotFound" }));
      renderApp(["/vehicles", "/vehicles/42"]);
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

    it("should show Mis vehículos at /vehicles with a single getMe (CA1, RN4)", async () => {
      renderApp(["/vehicles"]);
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(
        await screen.findByRole("link", { name: vehicleLink("AB 123 CD", "3 services") })
      ).toBeVisible();
      expect(mockedService.getMe).toHaveBeenCalledTimes(1);
    });

    it("should show Agregar vehículo at /vehicles/new", async () => {
      renderApp(["/vehicles/new"]);
      expect(await findWindow("Agregar vehículo")).toBeInTheDocument();
    });

    it("should show the vehicle at /vehicles/42, also after mounting the app again (CA8)", async () => {
      const { unmount } = renderApp(["/vehicles/42"]);
      expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenCalledWith(42, FIRST_VIEW);
      unmount();
      renderApp(["/vehicles/42"]);
      expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      expect(mockedService.searchRecords).toHaveBeenCalledTimes(2);
    });

    it.each(["/services/new", "/edit", "/cualquier-cosa"])(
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
      renderWithNavigator(["/vehicles"]);
      await screen.findByText("Todavía no agregaste ningún vehículo.");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      await user.type(await screen.findByLabelText("Patente"), "ab-123-cd");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      expect(screen.getByText("Todavía no cargaste ningún service.")).toBeInTheDocument();
      expect(mockedService.searchRecords).not.toHaveBeenCalled();
      mockedService.getMe.mockResolvedValue(
        apiOk(
          createMockMe([
            { id: 42, plate: "AB 123 CD", recordCount: 0, lastRecord: null, currentMileage: null },
          ])
        )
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
      renderWithNavigator(["/vehicles"]);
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
      renderWithNavigator(["/vehicles/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "ir a la raíz" }));
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(await screen.findByRole("list")).toBeInTheDocument();
      expect(mockedService.getMe).toHaveBeenCalledTimes(2);
    });

    it("should keep the list below /vehicles/new without asking again after Cancelar", async () => {
      renderApp(["/vehicles/new"]);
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
      renderApp(["/vehicles/42/services/999/edit"]);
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
      renderApp(["/vehicles", "/vehicles/42"]);
      await findHeading("AB 123 CD");
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(createMockMe().vehicles.slice(1))));
      const user = userEvent.setup();
      await chooseVehicleAction(user, "Eliminar vehículo");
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

    it.each(["/vehicles", "/vehicles/42", "/vehicles/new"])(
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

    it("should go to Mis vehículos and not to the vehicle after logging in from /vehicles/42 (CL20)", async () => {
      mockedAccounts.login.mockResolvedValue(apiOk({ email: "ana@mail.com" }));
      serveVehicles([createMockVehicle()]);
      renderApp(["/vehicles/42"]);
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
      renderApp(["/signup"]);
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
      renderApp(["/verify-email/confirm/tok"]);
      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(await screen.findByText("Todavía no agregaste ningún vehículo.")).toBeInTheDocument();
      expect(screen.getByText("ana@mail.com")).toBeInTheDocument();
      expect(mockedAccounts.confirmEmail).toHaveBeenCalledWith("tok");
    });

    it("should go to the confirmation page with confirmPending for an unconfirmed account", async () => {
      mockedAccounts.login.mockResolvedValue(
        apiHttpError(403, { code: "emailNotConfirmed", email: "ana@mail.com" })
      );
      renderApp(["/login"]);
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
    renderApp(["/vehicles"]);
    expect(
      await screen.findByText("Tu sesión se cerró. Iniciá sesión de nuevo.")
    ).toBeInTheDocument();
  });

  it.each(["/login", "/signup", "/forgot-password"])(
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
      renderApp(["/login"]);
      const user = userEvent.setup();
      await user.click(await screen.findByRole("link", { name: "Me olvidé la contraseña" }));
      expect(await findHeading("Recuperá tu contraseña")).toBeInTheDocument();
    });

    it.each([
      ["without a session", apiHttpError<never>(401, { code: "noSession" })],
      ["with a session", apiOk(createMockMe())],
    ])("should open /reset-password/tok %s and end in L1 with passwordReset", async (_case, me) => {
      mockedService.getMe.mockResolvedValue(me);
      mockedAccounts.checkPasswordReset.mockResolvedValue(apiOk(null, 204));
      mockedAccounts.resetPassword.mockResolvedValue(apiOk(null, 204));
      renderApp(["/reset-password/tok"]);
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText("Contraseña nueva"), "nueva1234");
      await user.click(screen.getByRole("button", { name: "Guardar contraseña" }));
      expect(
        await screen.findByText("Listo. Ya podés entrar con tu contraseña nueva.")
      ).toHaveAttribute("role", "status");
      expect(screen.getByRole("heading", { level: 1, name: "Iniciá sesión" })).toBeInTheDocument();
    });
  });

  describe("logout", () => {
    it.each([
      ["without vehicles", createMockMe([])],
      ["with vehicles", createMockMe()],
    ])("should go from Mis vehículos %s to L1 with Cerrar sesión", async (_case, me) => {
      mockedService.getMe.mockResolvedValue(apiOk(me));
      mockedAccounts.logout.mockResolvedValue(apiOk(null, 204));
      renderApp(["/vehicles"]);
      await findHeading(myVehicles);
      const user = userEvent.setup();
      await logoutFromMenu(user);
      expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
    });

    it.each(["/vehicles/42", "/vehicles/42/edit", "/vehicles/42/services/new"])(
      "should show L1 without data when going back to %s after logging out",
      async (previous) => {
        signedIn();
        mockedAccounts.logout.mockResolvedValue(apiOk(null, 204));
        renderWithNavigator([previous, "/vehicles"]);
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
    it("should go from /profile/delete-account to L1 without a session", async () => {
      mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
      renderApp(["/profile/delete-account"]);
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

    const otherVehicle: Vehicle = { id: 57, plate: "A 123 BCD", currentMileage: null, records: [] };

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
      renderApp(["/vehicles", "/vehicles/42"]);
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
      renderApp(["/vehicles", "/vehicles/57"]);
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
      renderApp(["/vehicles", "/vehicles/42"]);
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
              currentMileage: null,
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
      renderApp(["/vehicles"]);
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
      currentMileage: null,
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
          expect(await chooseVehicleAction(user, "Corregir patente")).toHaveAccessibleName(
            "Corregir patente"
          );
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
        renderApp(["/vehicles", "/vehicles/57"]);
        await findHeading("A 123 BCD");
        mockedService.getMe.mockResolvedValue(apiOk(listWithout57()));
        await perform(setupUser());
        await expectMyVehiclesWithoutMotorcycle(true);
      }
    );

    it("should go to Mis vehículos without a notice when deleting a vehicle already deleted (CL14)", async () => {
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      renderApp(["/vehicles", "/vehicles/57"]);
      await findHeading("A 123 BCD");
      mockedService.getMe.mockResolvedValue(apiOk(listWithout57()));
      const user = setupUser();
      await chooseVehicleAction(user, "Eliminar vehículo");
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar vehículo" })
      );
      await expectMyVehiclesWithoutMotorcycle(false);
    });

    it("should show L8 when mounting the app again at its address, and go back to the list without a notice (CL13, RN5)", async () => {
      const { unmount } = renderApp(["/vehicles/57"]);
      await findHeading("A 123 BCD");
      unmount();
      mockedService.getMe.mockResolvedValue(apiOk(listWithout57()));
      mockedService.searchRecords.mockResolvedValue(notFound);
      renderApp(["/vehicles/57"]);
      expect(await findHeading("No encontramos lo que buscás.")).toBeInTheDocument();
      expect(screen.queryByText("A 123 BCD")).not.toBeInTheDocument();
      const user = setupUser();
      await user.click(screen.getByRole("link", { name: "Ir a Mis vehículos" }));
      await expectMyVehiclesWithoutMotorcycle(false);
    });
  });

  describe("correcting, deleting and adding again (US5)", () => {
    const motorcycle: Vehicle = { id: 57, plate: "A 123 BCD", currentMileage: null, records: [] };

    const deleteOpenVehicle = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
      await chooseVehicleAction(user, "Eliminar vehículo");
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
      renderApp(["/vehicles", "/vehicles/57"]);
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
              currentMileage: null,
            },
          ])
        )
      );
      serveVehicles([createMockVehicle()]);
      renderApp(["/vehicles", "/vehicles/42"]);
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
      renderApp(["/vehicles"]);
      const user = userEvent.setup();
      await user.click(await screen.findByRole("button", { name: "Agregar vehículo" }));
      await user.type(await screen.findByLabelText("Patente"), "A 123 BCD");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await findHeading("A 123 BCD")).toBeInTheDocument();
      mockedService.getMe.mockResolvedValue(
        apiOk(
          createMockMe([
            ...others,
            { id: 80, plate: "A 123 BCD", recordCount: 0, lastRecord: null, currentMileage: null },
          ])
        )
      );
      await user.click(backToMyVehicles());
      const link = await screen.findByRole("link", {
        name: vehicleLink("A 123 BCD", "Sin services"),
      });
      expect(link).toHaveAttribute("href", "/vehicles/80");
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(items.at(-1)).toContainElement(link);
    });

    it("should open Agregar vehículo after deleting one of 20 vehicles (escenario 8)", async () => {
      const full = createMockFullVehicleList();
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(full)));
      serveVehicles([{ id: 1, plate: full[0]!.plate, currentMileage: null, records: [] }]);
      renderApp(["/vehicles", "/vehicles/1"]);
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
      renderApp(["/vehicles", "/vehicles/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await chooseVehicleAction(user, "Corregir patente");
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
              currentMileage: null,
            },
            ...createMockMe().vehicles.slice(1),
          ])
        )
      );
      await user.click(backToMyVehicles());
      const link = await screen.findByRole("link", {
        name: vehicleLink("AC 456 DE", "3 services"),
      });
      expect(link).toHaveAttribute("href", "/vehicles/42");
      const items = within(screen.getByRole("list")).getAllByRole("listitem");
      expect(items[0]).toContainElement(link);
    });
  });

  describe("pages of a vehicle (US1)", () => {
    const vehicle37: Vehicle = {
      id: 42,
      plate: "AB 123 CD",
      currentMileage: null,
      records: createMockRecords37(),
    };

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
      renderWithNavigator(["/vehicles", "/vehicles/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await goToPage3(user);
      const calls = mockedService.searchRecords.mock.calls.length;
      await chooseVehicleAction(user, "Corregir patente");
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
      renderWithNavigator(["/vehicles"]);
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
      renderAppStrict(["/vehicles", "/vehicles/42?page=3"]);
      await findHeading("AB 123 CD");
      await waitForPage("Página 3 de 4");
      expect(firstKm()).toBe("85.000 km");
      expect(pagesAsked()).not.toContain(1);
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
        page: 3,
        query: "",
        year: null,
      });
      expect(currentAddress()).toBe("/vehicles/42?page=3");
    });

    it("should write the page of the vehicle in the address, so a copy of it opens the same page", async () => {
      renderWithNavigator(["/vehicles", "/vehicles/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await goToPage3(user);
      const address = currentAddress();
      expect(address).toBe("/vehicles/42?page=3");
      cleanup();
      mockedService.searchRecords.mockClear();
      renderAppStrict(["/vehicles", address!]);
      await findHeading("AB 123 CD");
      await waitForPage("Página 3 de 4");
      expect(pagesAsked()).not.toContain(1);
    });

    it("should show page 1 without filters when mounting again after a search, which is never in the address (FR-015)", async () => {
      renderWithNavigator(["/vehicles", "/vehicles/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();
      await goToPage3(user);
      await user.type(screen.getByLabelText("Buscar en los services"), "aceite");
      await waitForPage("Página 1 de 2");
      await waitFor(() => {
        expect(currentAddress()).toBe("/vehicles/42");
      });
      const address = currentAddress();
      cleanup();
      mockedService.searchRecords.mockClear();
      renderAppStrict(["/vehicles", address!]);
      await findHeading("AB 123 CD");
      await waitForPage("Página 1 de 4");
      expect(screen.getByLabelText("Buscar en los services")).toHaveValue("");
      expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, FIRST_VIEW);
    });

    it("should open the window of a service outside page 1 with its data, over page 1, when the address has no page (CL13)", async () => {
      renderApp(["/vehicles", "/vehicles/42", "/vehicles/42/services/7/edit"]);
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
      entries: string[] = ["/vehicles"]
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
      renderApp(["/vehicles"]);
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
      await chooseVehicleAction(user, "Eliminar vehículo");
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
      expect(currentAddress()).toBe("/vehicles?page=2");
    });

    it("should show page 2 when the app mounts at /vehicles?page=2, also with StrictMode (F5)", async () => {
      serveAccount(createMockVehicleSummaryList(13));
      renderAppStrict(["/vehicles?page=2"]);
      await waitForList("Página 2 de 2");
      expect(plates()).toEqual(["AA 013 AA"]);
      expect(mockedService.getMe).toHaveBeenLastCalledWith(2);
      expect(currentAddress()).toBe("/vehicles?page=2");
    });

    it("should correct the address with the last page that exists (RN6)", async () => {
      serveAccount(createMockVehicleSummaryList(13));
      renderAppStrict(["/vehicles?page=5"]);
      await waitForList("Página 2 de 2");
      await waitFor(() => {
        expect(currentAddress()).toBe("/vehicles?page=2");
      });
    });

    it("should go back to page 2 of Mis vehículos with Atrás from a vehicle of page 2", async () => {
      const user = await openPage2(20);
      await user.click(screen.getByRole("link", { name: /^AA 015 AA/ }));
      expect(await findHeading("AA 015 AA")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "volver" }));
      await waitForList("Página 2 de 2");
      expect(plates()[0]).toBe("AA 013 AA");
      expect(currentAddress()).toBe("/vehicles?page=2");
    });

    it("should show the page of an address that changes from outside, and page 1 again with Atrás", async () => {
      serveAccount(createMockVehicleSummaryList(13));
      renderWithNavigator(["/vehicles"], ["/vehicles?page=2"]);
      await waitForList("Página 1 de 2");
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "ir a /vehicles?page=2" }));
      await waitForList("Página 2 de 2");
      expect(plates()).toEqual(["AA 013 AA"]);
      expect(mockedService.getMe).toHaveBeenLastCalledWith(2);
      await user.click(screen.getByRole("button", { name: "volver" }));
      await waitForList("Página 1 de 2");
      expect(plates()[0]).toBe("AA 001 AA");
      expect(currentAddress()).toBe("/vehicles");
    });

    it("should keep the page in the address of Agregar vehículo", async () => {
      const user = await openPage2(13);
      await user.click(screen.getByRole("button", { name: "Agregar vehículo" }));
      await findWindow("Agregar vehículo");
      expect(currentAddress()).toBe("/vehicles/new?page=2");
    });

    it("should show page 1 of Mis vehículos when mounting the app again at /vehicles after entering a vehicle of page 2 (RN4)", async () => {
      const user = await openPage2(20);
      await user.click(screen.getByRole("link", { name: /^AA 015 AA/ }));
      expect(await findHeading("AA 015 AA")).toBeInTheDocument();
      cleanup();
      mockedService.getMe.mockClear();
      renderApp(["/vehicles"]);
      await waitForList("Página 1 de 2");
      expect(mockedService.getMe).toHaveBeenCalledWith();
    });

    it("should not add entries to the history when the page changes (RN4, CL8)", async () => {
      const user = await openPage2(13, ["/vehicles/1", "/vehicles"]);
      await user.click(screen.getByRole("button", { name: "volver" }));
      expect(await findHeading("AA 001 AA")).toBeInTheDocument();
    });

    it("should draw the same paginator in both screens (CA14)", async () => {
      serveAccount(createMockVehicleSummaryList(13));
      serveVehicles([
        { id: 42, plate: "AB 123 CD", currentMileage: null, records: createMockRecords37() },
      ]);
      renderWithNavigator(["/vehicles"], ["/vehicles/42"]);
      await waitForList("Página 1 de 2");
      const listPaginator = document.querySelector(".paginator")?.outerHTML;
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "ir a /vehicles/42" }));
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
      renderAppStrict(["/profile"]);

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

    it.each([["/profile"], ["/vehicles?page=2", "/profile"]])(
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
        expect(currentAddress()).toBe("/vehicles");
        expect(mockedService.getMe.mock.calls.length).toBeGreaterThan(calls);
      }
    );

    it("should take #/eliminar-cuenta to Mis vehículos with a session (CL24)", async () => {
      signedIn();
      renderAppStrict(["/eliminar-cuenta"]);

      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      await waitFor(() => {
        expect(currentAddress()).toBe("/vehicles");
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
      renderAppStrict(["/profile"]);
      await findHeading("Iniciá sesión");
      const user = userEvent.setup();

      await user.type(screen.getByLabelText("Email"), "ana@mail.com");
      await user.type(screen.getByLabelText("Contraseña"), "auto1234");
      await user.click(screen.getByRole("button", { name: "Entrar" }));

      expect(await findHeading(myVehicles)).toBeInTheDocument();
      expect(currentAddress()).toBe("/vehicles");
    });

    describe("Eliminar cuenta", () => {
      const openDeleteWindow = async (): Promise<ReturnType<typeof userEvent.setup>> => {
        signedIn();
        profileReady();
        renderWithNavigator(["/vehicles", "/profile"]);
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
        expect(currentAddress()).toBe("/profile");
        expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Eliminar cuenta" })).toHaveFocus();
      };

      it("should open the window over Mi perfil at #/profile/delete-account", async () => {
        await openDeleteWindow();
        expect(currentAddress()).toBe("/profile/delete-account");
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
        expect(currentAddress()).toBe("/profile");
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
        renderAppStrict(["/profile/delete-account"]);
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
        renderWithNavigator(["/vehicles", "/profile"]);
        await waitForProfile();
        const user = userEvent.setup();
        await user.click(screen.getByRole("link", { name: "Cambiar contraseña" }));
        await findWindow("Cambiar contraseña");
        return user;
      };

      it("should open #/profile/password over Mi perfil", async () => {
        await openPasswordWindow();
        expect(currentAddress()).toBe("/profile/password");
        expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
      });

      it("should open it again with empty fields when the app mounts there (CL19)", async () => {
        signedIn();
        profileReady();
        renderAppStrict(["/profile/password"]);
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
        expect(currentAddress()).toBe("/profile");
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
        renderWithNavigator(["/vehicles", "/profile"]);
        await waitForProfile();
        const user = userEvent.setup();
        await user.click(screen.getByRole("link", { name: "Cambiar email" }));
        await findWindow("Cambiar email");
        return user;
      };

      it("should open #/profile/email over Mi perfil", async () => {
        await openEmailWindow();
        expect(currentAddress()).toBe("/profile/email");
        expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
      });

      it("should open it again with empty fields when the app mounts there (CL19)", async () => {
        signedIn();
        profileReady();
        renderAppStrict(["/profile/email"]);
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
        expect(currentAddress()).toBe("/profile");
      });
    });

    describe("the link of the email change", () => {
      const LINK = "/verify-email-change/9MM9_hU-g1JCED4h8TLdG9cGyRvmI0RXZtvF2y0ud0c";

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
        expect(currentAddress()).toBe("/profile");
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
        renderAppStrict(["/profile"]);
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
          renderAppStrict(["/profile"]);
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
        renderAppStrict(["/vehicles"]);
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
      renderAppStrict(["/vehicles"]);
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
      const user = renderMenuApp(["/vehicles", "/vehicles/42"]);
      await findHeading("AB 123 CD");
      await openMenu(user);

      await goBack();

      await expectClosed();
      expect(currentAddress()).toBe("/vehicles/42");
      expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
      await goBack();
      expect(await findHeading(myVehicles)).toBeInTheDocument();
    });

    describe("with the menu of the vehicle (CL4 of v10)", () => {
      const vehicleMenuButton = (): HTMLElement =>
        screen.getByRole("button", { name: "Más acciones para AB 123 CD" });

      const visibleMenus = (): HTMLElement[] =>
        screen.queryAllByRole("menu").filter((menu) => menu.closest("[hidden]") === null);

      it("should close the account menu and open Más acciones with the same click", async () => {
        signedIn();
        const user = renderMenuApp(["/vehicles", "/vehicles/42"]);
        await findHeading("AB 123 CD");
        await openMenu(user);

        await user.click(vehicleMenuButton());

        await waitFor(() => {
          expect(screen.getByRole("menuitem", { name: "Corregir patente" })).toHaveFocus();
        });
        expect(menuButton()).toHaveAttribute("aria-expanded", "false");
        expect(vehicleMenuButton()).toHaveAttribute("aria-expanded", "true");
        expect(visibleMenus()).toHaveLength(1);
        await settle();

        await goBack();
        await waitFor(() => {
          expect(vehicleMenuButton()).toHaveAttribute("aria-expanded", "false");
        });
        expect(currentAddress()).toBe("/vehicles/42");
        expect(visibleMenus()).toHaveLength(0);
        await goBack();
        expect(await findHeading(myVehicles)).toBeInTheDocument();
      });

      it("should close Más acciones and open the account menu with the same click", async () => {
        signedIn();
        const user = renderMenuApp(["/vehicles", "/vehicles/42"]);
        await findHeading("AB 123 CD");
        await user.click(vehicleMenuButton());
        await waitFor(() => {
          expect(screen.getByRole("menuitem", { name: "Corregir patente" })).toHaveFocus();
        });

        await user.click(menuButton());

        await waitFor(() => {
          expect(screen.getByRole("menuitem", { name: "Mi perfil" })).toHaveFocus();
        });
        expect(vehicleMenuButton()).toHaveAttribute("aria-expanded", "false");
        expect(menuButton()).toHaveAttribute("aria-expanded", "true");
        expect(visibleMenus()).toHaveLength(1);
        await settle();

        await goBack();
        await expectClosed();
        expect(currentAddress()).toBe("/vehicles/42");
        expect(visibleMenus()).toHaveLength(0);
        await goBack();
        expect(await findHeading(myVehicles)).toBeInTheDocument();
      });
    });

    it("should not ask for anything nor show Cargando… when it opens in Mis vehículos (CA26, FR-013)", async () => {
      signedIn();
      const user = renderMenuApp(["/vehicles"]);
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
        const user = renderMenuApp(["/vehicles", "/vehicles/42"]);
        await findHeading("AB 123 CD");
        await openMenu(user);

        await close(user);

        await expectClosed();
        await settle();
        expect(currentAddress()).toBe("/vehicles/42");
        await goBack();
        expect(await findHeading(myVehicles)).toBeInTheDocument();
      }
    );

    it("should take the step out and go to Iniciá sesión with Cerrar sesión (FR-003)", async () => {
      signedIn();
      mockedAccounts.logout.mockResolvedValue(apiOk(null, 204));
      const user = renderMenuApp(["/vehicles", "/vehicles/42"]);
      await findHeading("AB 123 CD");
      await openMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "Cerrar sesión" }));

      expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
      expect(mockedAccounts.logout).toHaveBeenCalledTimes(1);
    });

    describe("a single touch outside (CL7)", () => {
      it("should close the menu and open the vehicle with a touch on its card; Atrás goes back to Mis vehículos", async () => {
        signedIn();
        const user = renderMenuApp(["/vehicles"]);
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
        const user = renderMenuApp(["/vehicles/42"]);
        await findHeading("AB 123 CD");
        await openMenu(user);

        await user.click(screen.getByRole("link", { name: "Guantera" }));

        expect(await findHeading(myVehicles)).toBeInTheDocument();
        await goBack();
        expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      });

      it("should go to ?page=2 with a touch on Siguiente, without extra steps", async () => {
        serveAccount(createMockVehicleSummaryList(13));
        serveVehicles([createMockVehicle()]);
        const user = renderMenuApp(["/vehicles/42", "/vehicles"]);
        await waitFor(() => {
          expect(screen.getByText("Página 1 de 2")).toBeInTheDocument();
        });
        await openMenu(user);

        await user.click(screen.getByRole("button", { name: "Página siguiente" }));

        await waitFor(() => {
          expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
        });
        await waitFor(() => {
          expect(currentAddress()).toBe("/vehicles?page=2");
        });
        await goBack();
        expect(await findHeading("AB 123 CD")).toBeInTheDocument();
      });

      it("should close the menu and leave the focus in the search with a touch on it", async () => {
        signedIn();
        const user = renderMenuApp(["/vehicles/42"]);
        await findHeading("AB 123 CD");
        await openMenu(user);

        await user.click(screen.getByLabelText("Buscar en los services"));

        await expectClosed();
        await settle();
        expect(screen.getByLabelText("Buscar en los services")).toHaveFocus();
        expect(currentAddress()).toBe("/vehicles/42");
      });
    });

    it("should go to #/profile with Mi perfil from page 2 of Mis vehículos, and Atrás goes back to /vehicles?page=2 (RN3)", async () => {
      serveAccount(createMockVehicleSummaryList(13));
      mockedAccounts.getProfile.mockResolvedValue(
        apiOk({ email: "ana@mail.com", pendingEmail: null })
      );
      const user = renderMenuApp(["/vehicles?page=2"]);
      await waitFor(() => {
        expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
      });
      await openMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "Mi perfil" }));

      expect(await findHeading("Mi perfil")).toBeInTheDocument();
      expect(currentAddress()).toBe("/profile");
      await expectClosed();
      await goBack();
      await waitFor(() => {
        expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
      });
      expect(currentAddress()).toBe("/vehicles?page=2");
    });

    it("should only close with Mi perfil when it is already in #/profile, without extra steps (CL25)", async () => {
      signedIn();
      mockedAccounts.getProfile.mockResolvedValue(
        apiOk({ email: "ana@mail.com", pendingEmail: null })
      );
      const user = renderMenuApp(["/vehicles", "/profile"]);
      await findHeading("Mi perfil");
      await openMenu(user);

      await user.click(screen.getByRole("menuitem", { name: "Mi perfil" }));

      await expectClosed();
      await settle();
      expect(currentAddress()).toBe("/profile");
      await goBack();
      expect(await findHeading(myVehicles)).toBeInTheDocument();
    });

    it("should leave no extra steps when it opens and closes right away", async () => {
      signedIn();
      renderMenuApp(["/vehicles", "/vehicles/42"]);
      await findHeading("AB 123 CD");

      fireEvent.click(menuButton());
      fireEvent.click(menuButton());

      await expectClosed();
      await settle();
      expect(currentAddress()).toBe("/vehicles/42");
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
      renderAppStrict(["/vehicles", "/vehicles/42"]);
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
      renderAppStrict(["/vehicles", "/vehicles/42"]);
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
      renderAppStrict(["/vehicles", "/vehicles/42"]);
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
      currentMileage: null,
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
      const { container } = renderAppStrict(["/vehicles", "/vehicles/42"]);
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
      const { container } = renderAppStrict(["/vehicles", "/vehicles/42", "/vehicles/42/edit"]);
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
      [
        "¿Eliminar este service?",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          await user.click(screen.getAllByRole("button", { name: /^Eliminar service del / })[0]!);
        },
      ],
      [
        "¿Eliminar AB 123 CD?",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          await chooseVehicleAction(user, "Eliminar vehículo");
        },
      ],
    ])("should pass with the confirmation %s", async (title, openConfirmation) => {
      signedIn();
      const { container } = renderAppStrict(["/vehicles", "/vehicles/42"]);
      await findHeading("AB 123 CD");
      const user = userEvent.setup();

      await openConfirmation(user);

      expect(await screen.findByRole("dialog", { name: title })).toBeInTheDocument();
      await expectAccessible(container);
    });

    it("should pass in Mi perfil with the account menu open", async () => {
      signedIn();
      mockedAccounts.getProfile.mockResolvedValue(
        apiOk({ email: "ana@mail.com", pendingEmail: null })
      );
      const { container } = renderAppStrict(["/profile"]);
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
      const { container } = renderAppStrict(["/vehicles"]);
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
      renderApp(["/vehicles/42"]);
      expect(await screen.findByText("Todavía no cargaste ningún service.")).toBeInTheDocument();
    });

    it("should show the bar with Actualizar kilometraje and Más acciones after adding a vehicle, and open the mileage window (RN5 of v10, FR-005)", async () => {
      serveAccount(createMockVehicleSummaryList(2));
      renderWithNavigator(["/vehicles"]);
      const user = userEvent.setup();
      await user.click(await screen.findByRole("button", { name: "Agregar vehículo" }));
      await user.type(await screen.findByLabelText("Patente"), "AC 456 EF");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await findHeading("AC 456 EF")).toBeInTheDocument();
      expect(await screen.findByText("Todavía no cargaste ningún service.")).toBeInTheDocument();
      const bar = document.querySelector(".vehicle-actions");
      expect(
        Array.from(bar?.querySelectorAll("button:not([role='menuitem'])") ?? []).map(
          (button) => button.id
        )
      ).toEqual(["update-mileage", "vehicle-menu-button"]);
      expect(
        screen.getByRole("button", { name: "Más acciones para AC 456 EF" })
      ).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "Actualizar kilometraje" }));
      expect(await findWindow("Actualizar kilometraje")).toBeInTheDocument();
      expect(currentAddress()).toBe("/vehicles/3/mileage");
    });
  });

  describe("new addresses (RN3 of 008)", () => {
    describe("with a session", () => {
      beforeEach(signedInWith37);

      it.each([
        ["/vehicles", myVehicles, null],
        ["/vehicles/new", myVehicles, "Agregar vehículo"],
        ["/vehicles/42", "AB 123 CD", null],
        ["/vehicles/42/edit", "AB 123 CD", "Corregir patente"],
        ["/vehicles/42/mileage", "AB 123 CD", "Actualizar kilometraje"],
        ["/vehicles/42/services/new", "AB 123 CD", "Agregar service"],
        ["/vehicles/42/services/7/edit", "AB 123 CD", "Editar service"],
        ["/profile", "Mi perfil", null],
        ["/profile/email", "Mi perfil", "Cambiar email"],
        ["/profile/password", "Mi perfil", "Cambiar contraseña"],
        ["/profile/delete-account", "Mi perfil", "Eliminar tu cuenta"],
      ])(
        "should show %s without changing the address (CA6, CA12, SC-004)",
        async (path, heading, window) => {
          renderAppStrict([path]);
          if (window !== null) expect(await findWindow(window)).toBeInTheDocument();
          expect(await findHeading(heading)).toBeInTheDocument();
          expect(currentAddress()).toBe(path);
        }
      );

      it("should show page 2 with 2024 chosen at /vehicles/42?page=2&year=2024 (escenario 3)", async () => {
        serveVehicles([
          {
            id: 42,
            plate: "AB 123 CD",
            currentMileage: null,
            records: recordsByYear([
              [2024, 15],
              [2019, 5],
            ]),
          },
        ]);
        renderAppStrict(["/vehicles/42?page=2&year=2024"]);
        await findHeading("AB 123 CD");
        await waitFor(() => {
          expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
        });
        expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("2024");
        expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
          page: 2,
          query: "",
          year: 2024,
        });
        expect(currentAddress()).toBe("/vehicles/42?page=2&year=2024");
      });

      it("should show page 2 of Mis vehículos at /vehicles?page=2 (escenario 3)", async () => {
        serveAccount(createMockVehicleSummaryList(13));
        renderAppStrict(["/vehicles?page=2"]);
        await findHeading(myVehicles);
        await waitFor(() => {
          expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
        });
        expect(mockedService.getMe).toHaveBeenLastCalledWith(2);
        expect(currentAddress()).toBe("/vehicles?page=2");
      });

      it("should take / to /vehicles, and volver does not go through / (CA14, FR-008)", async () => {
        renderWithNavigator(["/vehicles/42", "/"]);
        expect(await findHeading(myVehicles)).toBeInTheDocument();
        expect(currentAddress()).toBe("/vehicles");
        const user = userEvent.setup();
        await user.click(screen.getByRole("button", { name: "volver" }));
        expect(await findHeading("AB 123 CD")).toBeInTheDocument();
        expect(currentAddress()).toBe("/vehicles/42");
      });

      it("should take an unknown address to /vehicles (CA15, FR-009)", async () => {
        renderAppStrict(["/cualquier-cosa"]);
        expect(await findHeading(myVehicles)).toBeInTheDocument();
        expect(currentAddress()).toBe("/vehicles");
      });

      it("should show No encontramos lo que buscás. at /vehicles/999999 (escenario 8)", async () => {
        renderAppStrict(["/vehicles/999999"]);
        expect(await findHeading(notFoundTitle)).toBeInTheDocument();
        expect(currentAddress()).toBe("/vehicles/999999");
      });

      it("should show No encontramos lo que buscás. at /vehicles/new/edit (escenario 8)", async () => {
        renderAppStrict(["/vehicles/new/edit"]);
        expect(await findHeading(notFoundTitle)).toBeInTheDocument();
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
        expect(currentAddress()).toBe("/vehicles/new/edit");
      });
    });

    describe("without a session", () => {
      beforeEach(signedOut);

      it.each([
        ["/login", "Iniciá sesión"],
        ["/signup", "Creá tu cuenta"],
        ["/forgot-password", "Recuperá tu contraseña"],
      ])("should show %s without changing the address", async (path, heading) => {
        renderAppStrict([path]);
        expect(await findHeading(heading)).toBeInTheDocument();
        expect(currentAddress()).toBe(path);
      });

      it("should show /verify-email with the state that Iniciá sesión leaves", async () => {
        renderAppStrict([
          { pathname: "/verify-email", state: { email: "ana@mail.com", confirm: "pending" } },
        ]);
        expect(await findHeading("Confirmá tu email")).toBeInTheDocument();
        expect(currentAddress()).toBe("/verify-email");
      });

      it("should show the screen of /verify-email/confirm/tok", async () => {
        mockedAccounts.confirmEmail.mockResolvedValue(apiHttpError(410, { code: "linkExpired" }));
        renderAppStrict(["/verify-email/confirm/tok"]);
        expect(await findHeading("Este enlace ya no sirve")).toBeInTheDocument();
        expect(mockedAccounts.confirmEmail).toHaveBeenCalledWith("tok");
        expect(currentAddress()).toBe("/verify-email/confirm/tok");
      });

      it("should show the screen of /reset-password/tok", async () => {
        mockedAccounts.checkPasswordReset.mockResolvedValue(apiOk(null, 204));
        renderAppStrict(["/reset-password/tok"]);
        expect(await findHeading("Creá una contraseña nueva")).toBeInTheDocument();
        expect(mockedAccounts.checkPasswordReset).toHaveBeenCalledWith("tok");
        expect(currentAddress()).toBe("/reset-password/tok");
      });

      it("should show the screen of /verify-email-change/tok", async () => {
        mockedAccounts.confirmEmailChange.mockResolvedValue(apiOk({ email: "ana.perez@mail.com" }));
        renderAppStrict(["/verify-email-change/tok"]);
        expect(await findHeading("Email actualizado")).toBeInTheDocument();
        expect(mockedAccounts.confirmEmailChange).toHaveBeenCalledWith("tok");
        expect(currentAddress()).toBe("/verify-email-change/tok");
      });

      it("should take / to /login, and volver does not go through / (CA14, FR-008)", async () => {
        renderWithNavigator(["/forgot-password", "/"]);
        expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
        expect(currentAddress()).toBe("/login");
        const user = userEvent.setup();
        await user.click(screen.getByRole("button", { name: "volver" }));
        expect(await findHeading("Recuperá tu contraseña")).toBeInTheDocument();
        expect(currentAddress()).toBe("/forgot-password");
      });

      it("should take an unknown address to /login (CA15, FR-009)", async () => {
        renderAppStrict(["/cualquier-cosa"]);
        expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
        expect(currentAddress()).toBe("/login");
      });
    });
  });

  describe("old addresses (RN4 of 008)", () => {
    describe("with a session", () => {
      beforeEach(signedInWith37);

      it.each([
        ["/", "/vehicles", myVehicles, null],
        ["/vehiculos/nuevo", "/vehicles/new", myVehicles, "Agregar vehículo"],
        ["/vehiculos/42", "/vehicles/42", "AB 123 CD", null],
        ["/vehiculos/42/patente/corregir", "/vehicles/42/edit", "AB 123 CD", "Corregir patente"],
        [
          "/vehiculos/42/services/nuevo",
          "/vehicles/42/services/new",
          "AB 123 CD",
          "Agregar service",
        ],
        [
          "/vehiculos/42/services/7/editar",
          "/vehicles/42/services/7/edit",
          "AB 123 CD",
          "Editar service",
        ],
        ["/perfil", "/profile", "Mi perfil", null],
        ["/perfil/email", "/profile/email", "Mi perfil", "Cambiar email"],
        ["/perfil/contrasena", "/profile/password", "Mi perfil", "Cambiar contraseña"],
        ["/perfil/eliminar-cuenta", "/profile/delete-account", "Mi perfil", "Eliminar tu cuenta"],
      ])(
        "should take %s to %s and show the same (CA7–CA9, SC-005)",
        async (path, address, heading, window) => {
          renderAppStrict([path]);
          if (window !== null) expect(await findWindow(window)).toBeInTheDocument();
          expect(await findHeading(heading)).toBeInTheDocument();
          expect(currentAddress()).toBe(address);
        }
      );

      it("should replace /perfil in the history, so volver goes to Mis vehículos (CL12)", async () => {
        renderWithNavigator(["/vehicles", "/perfil"]);
        expect(await findHeading("Mi perfil")).toBeInTheDocument();
        expect(currentAddress()).toBe("/profile");
        const user = userEvent.setup();
        await user.click(screen.getByRole("button", { name: "volver" }));
        expect(await findHeading(myVehicles)).toBeInTheDocument();
        expect(currentAddress()).toBe("/vehicles");
      });

      it("should take /crear-cuenta to /vehicles (CL11)", async () => {
        renderAppStrict(["/crear-cuenta"]);
        expect(await findHeading(myVehicles)).toBeInTheDocument();
        expect(currentAddress()).toBe("/vehicles");
      });

      it("should show page 3 with 2019 chosen at /vehicles/42?page=3&year=2019 (escenario 4)", async () => {
        serveVehicles([
          {
            id: 42,
            plate: "AB 123 CD",
            currentMileage: null,
            records: recordsByYear([
              [2024, 5],
              [2019, 25],
            ]),
          },
        ]);
        renderAppStrict(["/vehiculos/42?pagina=3&anio=2019"]);
        await findHeading("AB 123 CD");
        await waitFor(() => {
          expect(screen.getByText("Página 3 de 3")).toBeInTheDocument();
        });
        expect(screen.getByRole("combobox", { name: "Año" })).toHaveValue("2019");
        expect(mockedService.searchRecords).toHaveBeenLastCalledWith(42, {
          page: 3,
          query: "",
          year: 2019,
        });
        expect(currentAddress()).toBe("/vehicles/42?page=3&year=2019");
      });

      it.each([
        ["/vehicles?pagina=2", "/vehicles?page=2"],
        ["/vehicles?pagina=99", "/vehicles?page=2"],
        ["/?pagina=2", "/vehicles?page=2"],
      ])("should take %s to %s (CL8)", async (path, address) => {
        serveAccount(createMockVehicleSummaryList(13));
        renderAppStrict([path]);
        await findHeading(myVehicles);
        await waitFor(() => {
          expect(screen.getByText("Página 2 de 2")).toBeInTheDocument();
        });
        await waitFor(() => {
          expect(currentAddress()).toBe(address);
        });
      });

      it("should show Agregar vehículo at /vehicles/new for /vehicles/new/ (CL10)", async () => {
        renderAppStrict(["/vehicles/new/"]);
        expect(await findWindow("Agregar vehículo")).toBeInTheDocument();
        expect(currentAddress()).toBe("/vehicles/new");
      });

      it("should show the skeleton of Mis vehículos, not of a vehicle, at /vehicles/ while getMe has not answered (CL10, R8)", () => {
        mockedService.getMe.mockReturnValue(deferred<ApiResult<Me>>().promise);
        const { container } = renderAppStrict(["/vehicles/"]);
        expect(screen.getByRole("heading", { level: 1, name: myVehicles })).toBeInTheDocument();
        expect(container.querySelector(".skeleton-list")).not.toBeNull();
        expect(container.querySelector(".vehicle-screen-skeleton")).toBeNull();
        expect(currentAddress()).toBe("/vehicles");
      });

      it("should take /eliminar-cuenta of v4 to /vehicles (CL7)", async () => {
        renderAppStrict(["/eliminar-cuenta"]);
        expect(await findHeading(myVehicles)).toBeInTheDocument();
        expect(currentAddress()).toBe("/vehicles");
      });

      it("should show No encontramos lo que buscás. at /vehicles/57 for /vehiculos/57 (CL3)", async () => {
        renderAppStrict(["/vehiculos/57"]);
        expect(await findHeading(notFoundTitle)).toBeInTheDocument();
        expect(currentAddress()).toBe("/vehicles/57");
      });

      it("should show No encontramos lo que buscás. inside the window for /vehiculos/42/services/999/editar (CL3)", async () => {
        renderAppStrict(["/vehiculos/42/services/999/editar"]);
        const window = await findWindow("Editar service");
        expect(
          await within(window).findByRole("heading", { level: 2, name: notFoundTitle })
        ).toBeInTheDocument();
        expect(currentAddress()).toBe("/vehicles/42/services/999/edit");
      });
    });

    describe("without a session", () => {
      beforeEach(signedOut);

      it.each([
        ["/iniciar-sesion", "/login", "Iniciá sesión"],
        ["/crear-cuenta", "/signup", "Creá tu cuenta"],
        ["/recuperar-contrasena", "/forgot-password", "Recuperá tu contraseña"],
      ])("should take %s to %s and show the same", async (path, address, heading) => {
        renderAppStrict([path]);
        expect(await findHeading(heading)).toBeInTheDocument();
        expect(currentAddress()).toBe(address);
      });

      it.each(["/confirma-tu-email", "/verify-email"])(
        "should end in /login for %s without an email just loaded (CL9)",
        async (path) => {
          renderAppStrict([path]);
          expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
          expect(currentAddress()).toBe("/login");
        }
      );

      it.each(["/vehiculos/42", "/perfil/contrasena"])(
        "should end in /login for %s, and in Mis vehículos at /vehicles after logging in (CL6)",
        async (path) => {
          mockedAccounts.login.mockResolvedValue(apiOk({ email: "ana@mail.com" }));
          renderAppStrict([path]);
          expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
          expect(currentAddress()).toBe("/login");
          const user = userEvent.setup();
          await user.type(screen.getByLabelText("Email"), "ana@mail.com");
          await user.type(screen.getByLabelText("Contraseña"), "auto1234");
          signedInWith37();
          await user.click(screen.getByRole("button", { name: "Entrar" }));
          expect(await findHeading(myVehicles)).toBeInTheDocument();
          expect(currentAddress()).toBe("/vehicles");
        }
      );

      it.each(["/iniciar-sesion/", "/login/"])("should take %s to /login (CL10)", async (path) => {
        renderAppStrict([path]);
        expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
        expect(currentAddress()).toBe("/login");
      });

      it("should take /eliminar-cuenta of v4 to /login (CL7)", async () => {
        renderAppStrict(["/eliminar-cuenta"]);
        expect(await findHeading("Iniciá sesión")).toBeInTheDocument();
        expect(currentAddress()).toBe("/login");
      });

      describe("old links of the emails, with StrictMode (RN5)", () => {
        it("should take /confirmar-email/tok to /verify-email/confirm/tok and confirm once", async () => {
          mockedAccounts.confirmEmail.mockReturnValue(
            deferred<ApiResult<{ email: string }>>().promise
          );
          renderAppStrict(["/confirmar-email/tok"]);
          await waitFor(() => {
            expect(mockedAccounts.confirmEmail).toHaveBeenCalledWith("tok");
          });
          expect(currentAddress()).toBe("/verify-email/confirm/tok");
          expect(mockedAccounts.confirmEmail).toHaveBeenCalledTimes(1);
        });

        it("should take /contrasena-nueva/9MM9_hU-g1JC to /reset-password/9MM9_hU-g1JC and save the new password (escenario 5)", async () => {
          mockedAccounts.checkPasswordReset.mockResolvedValue(apiOk(null, 204));
          mockedAccounts.resetPassword.mockResolvedValue(apiOk(null, 204));
          renderAppStrict(["/contrasena-nueva/9MM9_hU-g1JC"]);
          expect(await findHeading("Creá una contraseña nueva")).toBeInTheDocument();
          expect(currentAddress()).toBe("/reset-password/9MM9_hU-g1JC");
          expect(mockedAccounts.checkPasswordReset).toHaveBeenCalledTimes(1);
          expect(mockedAccounts.checkPasswordReset).toHaveBeenCalledWith("9MM9_hU-g1JC");
          const user = userEvent.setup();
          await user.type(screen.getByLabelText("Contraseña nueva"), "nueva1234");
          await user.click(screen.getByRole("button", { name: "Guardar contraseña" }));
          expect(
            await screen.findByText("Listo. Ya podés entrar con tu contraseña nueva.")
          ).toBeInTheDocument();
          expect(mockedAccounts.resetPassword).toHaveBeenCalledWith("9MM9_hU-g1JC", "nueva1234");
          expect(currentAddress()).toBe("/login");
        });

        it("should take /confirmar-nuevo-email/tok to /verify-email-change/tok and confirm once", async () => {
          mockedAccounts.confirmEmailChange.mockResolvedValue(
            apiOk({ email: "ana.perez@mail.com" })
          );
          renderAppStrict(["/confirmar-nuevo-email/tok"]);
          expect(await findHeading("Email actualizado")).toBeInTheDocument();
          expect(currentAddress()).toBe("/verify-email-change/tok");
          expect(mockedAccounts.confirmEmailChange).toHaveBeenCalledTimes(1);
          expect(mockedAccounts.confirmEmailChange).toHaveBeenCalledWith("tok");
        });

        it.each([
          [
            "/confirmar-email/tok",
            "/verify-email/confirm/tok",
            (): void => {
              mockedAccounts.confirmEmail.mockResolvedValue(
                apiHttpError(410, { code: "linkExpired" })
              );
            },
          ],
          [
            "/contrasena-nueva/tok",
            "/reset-password/tok",
            (): void => {
              mockedAccounts.checkPasswordReset.mockResolvedValue(
                apiHttpError(410, { code: "linkExpired" })
              );
            },
          ],
          [
            "/confirmar-nuevo-email/tok",
            "/verify-email-change/tok",
            (): void => {
              mockedAccounts.confirmEmailChange.mockResolvedValue(
                apiHttpError(410, { code: "linkExpired" })
              );
            },
          ],
        ])(
          "should show Este enlace ya no sirve at the new address for a used %s (CL2)",
          async (path, address, answer) => {
            answer();
            renderAppStrict([path]);
            expect(await findHeading("Este enlace ya no sirve")).toBeInTheDocument();
            expect(currentAddress()).toBe(address);
          }
        );

        it("should confirm /confirmar-email/tok with the session of another account, like the new link (CL13)", async () => {
          mockedService.getMe.mockReset();
          mockedService.getMe.mockResolvedValueOnce(
            apiOk({ ...createMockMe([]), email: "beto@mail.com" })
          );
          mockedService.getMe.mockResolvedValue(apiOk(createMockMe([])));
          mockedAccounts.confirmEmail.mockResolvedValue(apiOk({ email: "ana@mail.com" }));
          renderAppStrict(["/confirmar-email/tok"]);
          expect(await findHeading(myVehicles)).toBeInTheDocument();
          expect(
            await screen.findByText("Todavía no agregaste ningún vehículo.")
          ).toBeInTheDocument();
          expect(screen.getByText("ana@mail.com")).toBeInTheDocument();
          expect(mockedAccounts.confirmEmail).toHaveBeenCalledTimes(1);
          expect(mockedAccounts.confirmEmail).toHaveBeenCalledWith("tok");
          expect(currentAddress()).toBe("/vehicles");
        });
      });
    });
  });

  describe("first entry of a redirected address (R9, CA9, CA13)", () => {
    beforeEach(signedInWith37);

    const waitForClosedWindow = async (): Promise<void> => {
      await waitFor(() => {
        expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
      });
    };

    it.each([
      [
        "Cancelar",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          await user.click(screen.getByRole("button", { name: "Cancelar" }));
        },
      ],
      [
        "the X",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          await user.click(screen.getByRole("button", { name: "Cerrar" }));
        },
      ],
      [
        "Escape",
        (): Promise<void> => {
          fireEvent(screen.getByRole("dialog"), new Event("cancel", { cancelable: true }));
          return Promise.resolve();
        },
      ],
      [
        "Guardar",
        async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
          await user.type(screen.getByLabelText("Kilometraje"), "200000");
          await user.type(screen.getByLabelText("Qué se hizo"), "Cambio de aceite");
          await user.click(screen.getByRole("button", { name: "Guardar" }));
        },
      ],
    ])(
      "should close /vehiculos/42/services/nuevo with %s and show the vehicle at /vehicles/42",
      async (_closer, close) => {
        renderAppStrict(["/vehiculos/42/services/nuevo"]);
        await findWindow("Agregar service");
        await findHeading("AB 123 CD");
        await close(userEvent.setup());
        await waitForClosedWindow();
        expect(screen.getByRole("heading", { level: 1, name: "AB 123 CD" })).toBeInTheDocument();
        expect(currentAddress()).toBe("/vehicles/42");
      }
    );

    it("should close /perfil/contrasena with Cancelar and show Mi perfil at /profile", async () => {
      renderAppStrict(["/perfil/contrasena"]);
      await findWindow("Cambiar contraseña");
      await findHeading("Mi perfil");
      await userEvent.setup().click(screen.getByRole("button", { name: "Cancelar" }));
      await waitForClosedWindow();
      expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
      expect(currentAddress()).toBe("/profile");
    });

    it("should close /vehicles/new/ with Cancelar and show Mis vehículos at /vehicles", async () => {
      renderAppStrict(["/vehicles/new/"]);
      await findWindow("Agregar vehículo");
      await findHeading(myVehicles);
      await userEvent.setup().click(screen.getByRole("button", { name: "Cancelar" }));
      await waitForClosedWindow();
      expect(screen.getByRole("heading", { level: 1, name: myVehicles })).toBeInTheDocument();
      expect(currentAddress()).toBe("/vehicles");
    });

    it("should close /vehicles/42/services/new?pagina=2 with Cancelar and keep page 2 at /vehicles/42?page=2", async () => {
      renderAppStrict(["/vehicles/42/services/new?pagina=2"]);
      await findWindow("Agregar service");
      await findHeading("AB 123 CD");
      await userEvent.setup().click(screen.getByRole("button", { name: "Cancelar" }));
      await waitForClosedWindow();
      await waitFor(() => {
        expect(screen.getByText("Página 2 de 4")).toBeInTheDocument();
      });
      expect(currentAddress()).toBe("/vehicles/42?page=2");
    });
  });
});
