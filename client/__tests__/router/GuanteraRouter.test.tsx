import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useNavigate } from "react-router";

import type { JSX } from "react";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { GuanteraRouter } from "@/router/GuanteraRouter";

import { renderApp, renderWithProvider } from "@tests/__mocks__/render.mock";
import { apiHttpError, apiOk, createMockMe } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");
jest.mock("@/services/accountService");

const mockedService = jest.mocked(VehicleService);
const mockedAccounts = jest.mocked(AccountService);

const plateTitle = "Ingresá la patente de tu vehículo";

const BackButton = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        void navigate(-1);
      }}
    >
      volver
    </button>
  );
};

describe("GuanteraRouter", () => {
  describe("with a session", () => {
    it("should show P1 at the root without a vehicle", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(null)));
      renderApp();
      expect(
        await screen.findByRole("heading", { level: 1, name: plateTitle })
      ).toBeInTheDocument();
    });

    it("should show P2 at the root with a vehicle", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      renderApp();
      expect(
        await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
      ).toBeInTheDocument();
    });

    it("should redirect any other route to the root", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(null)));
      renderApp(["/cualquier-cosa"]);
      expect(
        await screen.findByRole("heading", { level: 1, name: plateTitle })
      ).toBeInTheDocument();
    });

    it("should go from P1 to P2 in the same route after registering the plate", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(null)));
      mockedService.registerPlate.mockResolvedValue(apiOk({ id: 42, plate: "AB 123 CD" }));
      renderApp();
      const user = userEvent.setup();
      await user.type(await screen.findByLabelText("Patente"), "ab-123-cd");
      await user.click(screen.getByRole("button", { name: "Guardar" }));
      expect(await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })).toHaveFocus();
      expect(screen.getByRole("button", { name: "Cargar service" })).toBeInTheDocument();
    });

    it("should show L8 for a service that is not in the account and go home", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      renderApp(["/services/999999/editar"]);
      expect(
        await screen.findByRole("heading", { level: 1, name: "No encontramos lo que buscás." })
      ).toBeInTheDocument();
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Ir al inicio" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
      ).toBeInTheDocument();
    });

    it("should show P1 after deleting the vehicle", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      mockedService.deleteVehicle.mockResolvedValue(apiOk(null, 204));
      renderApp();
      const user = userEvent.setup();
      await user.click(await screen.findByRole("button", { name: "Eliminar vehículo" }));
      await user.click(
        within(screen.getByRole("dialog")).getByRole("button", { name: "Eliminar" })
      );
      expect(await screen.findByRole("heading", { level: 1, name: plateTitle })).toHaveFocus();
    });
  });

  describe("without a session", () => {
    beforeEach(() => {
      mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
    });

    it.each(["/", "/services/nuevo"])(
      "should show Iniciá sesión at %s and no data (CA1)",
      async (path) => {
        renderApp([path]);
        expect(
          await screen.findByRole("heading", { level: 1, name: "Iniciá sesión" })
        ).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Crear una cuenta" })).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Me olvidé la contraseña" })).toBeInTheDocument();
        expect(screen.queryByText("AB 123 CD")).not.toBeInTheDocument();
      }
    );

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

    it("should end in P1 with Entraste como after the confirmation link (CA2)", async () => {
      mockedService.getMe.mockReset();
      mockedService.getMe.mockResolvedValueOnce(apiHttpError(401, { code: "noSession" }));
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe(null)));
      mockedAccounts.confirmEmail.mockResolvedValue(apiOk({ email: "ana@mail.com" }));
      renderApp(["/confirmar-email/tok"]);
      expect(
        await screen.findByRole("heading", { level: 1, name: plateTitle })
      ).toBeInTheDocument();
      expect(screen.getByText("Entraste como ana@mail.com")).toBeInTheDocument();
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

  it("should show sessionClosed in the login when the session closed (CL8)", async () => {
    mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));
    renderApp(["/"]);
    expect(
      await screen.findByText("Tu sesión se cerró. Iniciá sesión de nuevo.")
    ).toBeInTheDocument();
  });

  it.each(["/iniciar-sesion", "/crear-cuenta"])(
    "should go from %s to / with a session",
    async (path) => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      renderApp([path]);
      expect(
        await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
      ).toBeInTheDocument();
    }
  );

  describe("password recovery", () => {
    it("should go from Me olvidé la contraseña in L1 to L5 without a session", async () => {
      mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
      renderApp(["/iniciar-sesion"]);
      const user = userEvent.setup();
      await user.click(await screen.findByRole("link", { name: "Me olvidé la contraseña" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Recuperá tu contraseña" })
      ).toBeInTheDocument();
    });

    it("should go from /recuperar-contrasena to / with a session", async () => {
      mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
      renderApp(["/recuperar-contrasena"]);
      expect(
        await screen.findByRole("heading", { level: 1, name: "AB 123 CD" })
      ).toBeInTheDocument();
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
        await user.click(screen.getByRole("button", { name: "Guardar" }));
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
      ["P1", createMockMe(null), plateTitle],
      ["P2", createMockMe(), "AB 123 CD"],
    ])("should go from %s to L1 with Cerrar sesión", async (_page, me, heading) => {
      mockedService.getMe.mockResolvedValue(apiOk(me));
      mockedAccounts.logout.mockResolvedValue(apiOk(null, 204));
      renderApp(["/"]);
      await screen.findByRole("heading", { level: 1, name: heading });
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Iniciá sesión" })
      ).toBeInTheDocument();
    });

    it.each(["/", "/patente/corregir", "/services/nuevo"])(
      "should show L1 without data when going back to %s after logging out",
      async (previous) => {
        mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
        mockedAccounts.logout.mockResolvedValue(apiOk(null, 204));
        renderWithProvider(
          <>
            <GuanteraRouter />
            <BackButton />
          </>,
          [previous, "/"]
        );
        const user = userEvent.setup();
        await user.click(await screen.findByRole("button", { name: "Cerrar sesión" }));
        await screen.findByRole("heading", { level: 1, name: "Iniciá sesión" });
        await user.click(screen.getByRole("button", { name: "volver" }));
        expect(
          await screen.findByRole("heading", { level: 1, name: "Iniciá sesión" })
        ).toBeInTheDocument();
        expect(screen.queryByText("AB 123 CD")).not.toBeInTheDocument();
        expect(screen.queryByText("45.200 km")).not.toBeInTheDocument();
      }
    );
  });

  describe("delete account", () => {
    it.each([
      ["P1", createMockMe(null), plateTitle],
      ["P2", createMockMe(), "AB 123 CD"],
    ])("should go from %s to /eliminar-cuenta", async (_page, me, heading) => {
      mockedService.getMe.mockResolvedValue(apiOk(me));
      renderApp(["/"]);
      await screen.findByRole("heading", { level: 1, name: heading });
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Eliminar cuenta" }));
      expect(
        await screen.findByRole("heading", { level: 1, name: "Eliminar cuenta" })
      ).toBeInTheDocument();
    });

    it("should go from /eliminar-cuenta to L1 without a session", async () => {
      mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
      renderApp(["/eliminar-cuenta"]);
      expect(
        await screen.findByRole("heading", { level: 1, name: "Iniciá sesión" })
      ).toBeInTheDocument();
    });
  });
});
