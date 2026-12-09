import { render, screen, waitFor, within } from "@testing-library/react";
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

import { expectNoIcon } from "@tests/__mocks__/icon.mock";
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
        void navigate("/verify-email/confirm/tok2");
      }}
    >
      abrir otro enlace
    </button>
  );
};

const renderPage = (): RenderResult =>
  render(
    <StrictMode>
      <MemoryRouter initialEntries={["/verify-email/confirm/tok"]}>
        <GuanteraProvider>
          <Routes>
            <Route path="/vehicles" element={<p>inicio</p>} />
            <Route path="/login" element={<p>inicio de sesión</p>} />
            <Route path="/verify-email/confirm/:token" element={<EmailConfirmationLinkPage />} />
          </Routes>
          <OpenAnotherLink />
        </GuanteraProvider>
      </MemoryRouter>
    </StrictMode>
  );

const getCard = (): HTMLElement => {
  const card = document.querySelector<HTMLElement>(".auth-card");
  if (!card) throw new Error("sin tarjeta");
  return card;
};

describe("EmailConfirmationLinkPage", () => {
  describe("card (FR-006)", () => {
    it("should show the page inside the card with Guantera and the tagline", async () => {
      mockedAccounts.confirmEmail.mockResolvedValue(apiHttpError(410, { code: "linkExpired" }));
      renderPage();
      await waitFor(() => {
        expect(document.querySelector(".auth-card")).not.toBeNull();
      });
      expect(within(getCard()).getByText("Guantera").tagName).toBe("P");
      expect(
        within(getCard()).getByText("Tu libreta de services, siempre a mano.")
      ).toBeInTheDocument();
    });
  });

  beforeEach(() => {
    mockedVehicles.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
  });

  it("should call confirmEmail only once, also in StrictMode", async () => {
    mockedAccounts.confirmEmail.mockResolvedValue(apiNetworkError());
    renderPage();
    await screen.findByRole("heading", { level: 2, name: "No se pudo cargar." });
    expect(mockedAccounts.confirmEmail).toHaveBeenCalledTimes(1);
    expect(mockedAccounts.confirmEmail).toHaveBeenCalledWith("tok");
  });

  it("should show the card loading while it confirms (FR-015)", async () => {
    mockedAccounts.confirmEmail.mockReturnValue(new Promise(() => undefined));
    const { container } = renderPage();
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    expect(container.querySelector(".auth-card__skeleton")).toHaveAttribute("aria-hidden", "true");
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should load the account and go to /vehicles with 200", async () => {
    mockedAccounts.confirmEmail.mockResolvedValue(apiOk({ email: "ana@mail.com" }));
    mockedVehicles.getMe.mockResolvedValue(apiOk(createMockMe([])));
    renderPage();
    expect(await screen.findByText("inicio")).toBeInTheDocument();
  });

  it.each([
    ["linkExpired", 410],
    ["invalidPayload", 400],
  ] as const)(
    "should show Este enlace ya no sirve and Iniciar sesión with %s (FR-007)",
    async (code, status) => {
      mockedAccounts.confirmEmail.mockResolvedValue(apiHttpError(status, { code }));
      const { container } = renderPage();
      expect(
        await screen.findByRole("heading", { level: 1, name: "Este enlace ya no sirve" })
      ).toHaveFocus();
      expect(
        screen.getByText("Venció o ya se usó. Iniciá sesión para pedir uno nuevo.")
      ).toBeInTheDocument();
      expect(container.querySelector(".auth-card__state svg.lucide-link-2-off")).toHaveClass(
        "icon--state"
      );
      const link = screen.getByRole("link", { name: "Iniciar sesión" });
      expectNoIcon(
        link,
        screen.getByText("Guantera"),
        screen.getByText("Tu libreta de services, siempre a mano.")
      );
      expect(link).toHaveAttribute("href", "/login");
      expect(link).toHaveClass("action", "action--primary");
      expect(await axe(container)).toHaveNoViolations();
      const user = userEvent.setup();
      await user.click(link);
      expect(screen.getByText("inicio de sesión")).toBeInTheDocument();
    }
  );

  it("should show No se pudo cargar. below the title and retry without connection", async () => {
    mockedAccounts.confirmEmail.mockResolvedValueOnce(apiNetworkError());
    mockedAccounts.confirmEmail.mockResolvedValueOnce(apiHttpError(410, { code: "linkExpired" }));
    const { container } = renderPage();
    const state = await screen.findByRole("heading", { level: 2, name: "No se pudo cargar." });
    const title = screen.getByRole("heading", { level: 1, name: "Confirmá tu email" });
    expect(title.compareDocumentPosition(state) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(container.querySelector(".state-card svg.lucide-wifi-off")).toHaveClass("icon--state");
    expect(screen.getByText("Revisá tu conexión.")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    await waitFor(() => {
      expect(mockedAccounts.confirmEmail).toHaveBeenCalledTimes(2);
    });
    expect(
      await screen.findByRole("heading", { level: 1, name: "Este enlace ya no sirve" })
    ).toBeInTheDocument();
  });

  it("should confirm the new token when another link opens in the same tab", async () => {
    mockedAccounts.confirmEmail.mockResolvedValueOnce(apiHttpError(410, { code: "linkExpired" }));
    mockedAccounts.confirmEmail.mockResolvedValueOnce(apiOk({ email: "ana@mail.com" }));
    renderPage();
    await screen.findByRole("heading", { level: 1, name: "Este enlace ya no sirve" });
    mockedVehicles.getMe.mockResolvedValue(apiOk(createMockMe([])));
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "abrir otro enlace" }));
    expect(await screen.findByText("inicio")).toBeInTheDocument();
    expect(mockedAccounts.confirmEmail).toHaveBeenLastCalledWith("tok2");
  });
});
