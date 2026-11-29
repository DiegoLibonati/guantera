import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { StrictMode } from "react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";
import type { Me } from "@/types/app";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import NewPasswordPage from "@/pages/NewPasswordPage/NewPasswordPage";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import {
  apiHttpError,
  apiNetworkError,
  apiOk,
  createMockMe,
  deferred,
} from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");
jest.mock("@/services/accountService");

const mockedVehicles = jest.mocked(VehicleService);
const mockedAccounts = jest.mocked(AccountService);

const ShowState = (): JSX.Element => {
  const location = useLocation();
  return <p>inicio de sesión {JSON.stringify(location.state)}</p>;
};

const OpenAnotherLink = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        void navigate("/contrasena-nueva/tok2");
      }}
    >
      abrir otro enlace
    </button>
  );
};

const renderPage = (): RenderResult =>
  render(
    <StrictMode>
      <MemoryRouter initialEntries={["/contrasena-nueva/tok"]}>
        <GuanteraProvider>
          <Routes>
            <Route path="/iniciar-sesion" element={<ShowState />} />
            <Route path="/recuperar-contrasena" element={<p>recuperar</p>} />
            <Route path="/contrasena-nueva/:token" element={<NewPasswordPage />} />
          </Routes>
          <OpenAnotherLink />
        </GuanteraProvider>
      </MemoryRouter>
    </StrictMode>
  );

const renderForm = async (): Promise<RenderResult> => {
  mockedAccounts.checkPasswordReset.mockResolvedValue(apiOk(null, 204));
  const result = renderPage();
  await screen.findByLabelText("Contraseña nueva");
  return result;
};

const save = async (password: string): Promise<void> => {
  const user = userEvent.setup();
  if (password !== "") await user.type(screen.getByLabelText("Contraseña nueva"), password);
  await user.click(screen.getByRole("button", { name: "Guardar" }));
};

describe("NewPasswordPage", () => {
  beforeEach(() => {
    mockedVehicles.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
  });

  it("should check the link only once, also in StrictMode, with Cargando… while waiting", async () => {
    const pending = deferred<ApiResult<null>>();
    mockedAccounts.checkPasswordReset.mockReturnValue(pending.promise);
    renderPage();
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    pending.resolve(apiOk(null, 204));
    await screen.findByLabelText("Contraseña nueva");
    expect(mockedAccounts.checkPasswordReset).toHaveBeenCalledTimes(1);
    expect(mockedAccounts.checkPasswordReset).toHaveBeenCalledWith("tok");
  });

  it("should show the form when the link is valid", async () => {
    const { container } = await renderForm();
    expect(
      screen.getByRole("heading", { level: 1, name: "Creá una contraseña nueva" })
    ).toBeInTheDocument();
    const field = screen.getByLabelText("Contraseña nueva");
    expect(field).toHaveAttribute("autocomplete", "new-password");
    expect(field).toHaveAccessibleDescription("Entre 8 y 64 caracteres.");
    expect(screen.getByRole("button", { name: "Guardar" })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it.each([
    ["linkExpired", 410],
    ["invalidPayload", 400],
  ] as const)("should show linkExpired without a form with %s (CA10)", async (code, status) => {
    mockedAccounts.checkPasswordReset.mockResolvedValue(apiHttpError(status, { code }));
    const { container } = renderPage();
    expect(await screen.findByText("El enlace venció. Pedí uno nuevo.")).toHaveAttribute(
      "role",
      "alert"
    );
    expect(screen.queryByLabelText("Contraseña nueva")).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Pedir otro enlace" }));
    expect(screen.getByText("recuperar")).toBeInTheDocument();
  });

  it("should show loadError with Reintentar when the check has no connection", async () => {
    mockedAccounts.checkPasswordReset.mockResolvedValueOnce(apiNetworkError());
    mockedAccounts.checkPasswordReset.mockResolvedValueOnce(apiOk(null, 204));
    renderPage();
    await screen.findByText("No se pudo cargar. Revisá tu conexión e intentá de nuevo.");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByLabelText("Contraseña nueva")).toBeInTheDocument();
  });

  it("should validate RN2 before saving", async () => {
    await renderForm();
    await save("auto123");
    expect(
      screen.getByText("La contraseña tiene que tener al menos 8 caracteres.")
    ).toBeInTheDocument();
    expect(mockedAccounts.resetPassword).not.toHaveBeenCalled();
  });

  it("should end the session and go to the login with passwordReset on 204", async () => {
    mockedAccounts.resetPassword.mockResolvedValue(apiOk(null, 204));
    await renderForm();
    await save("nueva1234");
    expect(mockedAccounts.resetPassword).toHaveBeenCalledWith("tok", "nueva1234");
    expect(
      await screen.findByText('inicio de sesión {"notice":"passwordReset"}')
    ).toBeInTheDocument();
  });

  it("should work with a session too", async () => {
    mockedVehicles.getMe.mockResolvedValue(apiOk<Me>(createMockMe()));
    mockedAccounts.resetPassword.mockResolvedValue(apiOk(null, 204));
    await renderForm();
    await save("nueva1234");
    expect(
      await screen.findByText('inicio de sesión {"notice":"passwordReset"}')
    ).toBeInTheDocument();
  });

  it("should show linkExpired when saving with an expired link", async () => {
    mockedAccounts.resetPassword.mockResolvedValue(apiHttpError(410, { code: "linkExpired" }));
    await renderForm();
    await save("nueva1234");
    expect(await screen.findByText("El enlace venció. Pedí uno nuevo.")).toBeInTheDocument();
  });

  it("should show saveError and keep what was typed without connection", async () => {
    mockedAccounts.resetPassword.mockResolvedValue(apiNetworkError());
    await renderForm();
    await save("nueva1234");
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
      );
    });
    expect(screen.getByLabelText("Contraseña nueva")).toHaveValue("nueva1234");
  });

  it("should show Guardando… while waiting", async () => {
    const pending = deferred<ApiResult<null>>();
    mockedAccounts.resetPassword.mockReturnValue(pending.promise);
    await renderForm();
    await save("nueva1234");
    expect(screen.getByRole("button", { name: "Guardando…" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    pending.resolve(apiNetworkError());
    await screen.findByText("No se pudo guardar. Revisá tu conexión e intentá de nuevo.");
  });

  it("should check the new token when another link opens in the same tab", async () => {
    mockedAccounts.checkPasswordReset.mockResolvedValueOnce(
      apiHttpError(410, { code: "linkExpired" })
    );
    mockedAccounts.checkPasswordReset.mockResolvedValueOnce(apiOk(null, 204));
    renderPage();
    await screen.findByText("El enlace venció. Pedí uno nuevo.");
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "abrir otro enlace" }));
    expect(await screen.findByLabelText("Contraseña nueva")).toBeInTheDocument();
    expect(mockedAccounts.checkPasswordReset).toHaveBeenLastCalledWith("tok2");
    expect(mockedAccounts.checkPasswordReset).toHaveBeenCalledTimes(2);
  });
});
