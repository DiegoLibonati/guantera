import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { StrictMode } from "react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router";

import type { JSX } from "react";

import type { RenderResult } from "@testing-library/react";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import EmailConfirmationLinkPage from "@/pages/EmailConfirmationLinkPage/EmailConfirmationLinkPage";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { apiHttpError, apiNetworkError, apiOk, createMockMe } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");
jest.mock("@/services/accountService");

const mockedVehicles = jest.mocked(VehicleService);
const mockedAccounts = jest.mocked(AccountService);

const OpenAnotherLink = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        void navigate("/confirmar-email/tok2");
      }}
    >
      abrir otro enlace
    </button>
  );
};

const renderPage = (): RenderResult =>
  render(
    <StrictMode>
      <MemoryRouter initialEntries={["/confirmar-email/tok"]}>
        <GuanteraProvider>
          <Routes>
            <Route path="/" element={<p>inicio</p>} />
            <Route path="/iniciar-sesion" element={<p>inicio de sesión</p>} />
            <Route path="/confirmar-email/:token" element={<EmailConfirmationLinkPage />} />
          </Routes>
          <OpenAnotherLink />
        </GuanteraProvider>
      </MemoryRouter>
    </StrictMode>
  );

describe("EmailConfirmationLinkPage", () => {
  beforeEach(() => {
    mockedVehicles.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
  });

  it("should call confirmEmail only once, also in StrictMode", async () => {
    mockedAccounts.confirmEmail.mockResolvedValue(apiNetworkError());
    renderPage();
    await screen.findByText("No se pudo cargar. Revisá tu conexión e intentá de nuevo.");
    expect(mockedAccounts.confirmEmail).toHaveBeenCalledTimes(1);
    expect(mockedAccounts.confirmEmail).toHaveBeenCalledWith("tok");
  });

  it("should show the heading and Cargando… while waiting", () => {
    mockedAccounts.confirmEmail.mockReturnValue(new Promise(() => undefined));
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: "Confirmá tu email" })
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
  });

  it("should load the account and go to / with 200", async () => {
    mockedAccounts.confirmEmail.mockResolvedValue(apiOk({ email: "ana@mail.com" }));
    mockedVehicles.getMe.mockResolvedValue(apiOk(createMockMe(null)));
    renderPage();
    expect(await screen.findByText("inicio")).toBeInTheDocument();
  });

  it.each([
    ["linkExpired", 410],
    ["invalidPayload", 400],
  ] as const)("should show linkExpired and Iniciar sesión with %s", async (code, status) => {
    mockedAccounts.confirmEmail.mockResolvedValue(apiHttpError(status, { code }));
    const { container } = renderPage();
    expect(await screen.findByText("El enlace venció. Pedí uno nuevo.")).toHaveAttribute(
      "role",
      "alert"
    );
    expect(await axe(container)).toHaveNoViolations();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    expect(screen.getByText("inicio de sesión")).toBeInTheDocument();
  });

  it("should show loadError and retry without connection", async () => {
    mockedAccounts.confirmEmail.mockResolvedValueOnce(apiNetworkError());
    mockedAccounts.confirmEmail.mockResolvedValueOnce(apiHttpError(410, { code: "linkExpired" }));
    const { container } = renderPage();
    await screen.findByText("No se pudo cargar. Revisá tu conexión e intentá de nuevo.");
    expect(await axe(container)).toHaveNoViolations();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => {
      expect(mockedAccounts.confirmEmail).toHaveBeenCalledTimes(2);
    });
    expect(await screen.findByText("El enlace venció. Pedí uno nuevo.")).toBeInTheDocument();
  });

  it("should confirm the new token when another link opens in the same tab", async () => {
    mockedAccounts.confirmEmail.mockResolvedValueOnce(apiHttpError(410, { code: "linkExpired" }));
    mockedAccounts.confirmEmail.mockResolvedValueOnce(apiOk({ email: "ana@mail.com" }));
    renderPage();
    await screen.findByText("El enlace venció. Pedí uno nuevo.");
    mockedVehicles.getMe.mockResolvedValue(apiOk(createMockMe(null)));
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "abrir otro enlace" }));
    expect(await screen.findByText("inicio")).toBeInTheDocument();
    expect(mockedAccounts.confirmEmail).toHaveBeenLastCalledWith("tok2");
  });
});
