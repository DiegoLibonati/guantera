import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { Route, Routes, useLocation } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";
import type { NoticeKey } from "@/types/app";

import LoginPage from "@/pages/LoginPage/LoginPage";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { expectAlertMessage, expectAlertRegion, expectNoIcon } from "@tests/__mocks__/icon.mock";
import { renderWithProvider } from "@tests/__mocks__/render.mock";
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
  return <p>confirmá {JSON.stringify(location.state)}</p>;
};

const renderPage = async (notice?: NoticeKey): Promise<RenderResult> => {
  const result = renderWithProvider(
    <Routes>
      <Route path="/" element={<p>inicio</p>} />
      <Route path="/iniciar-sesion" element={<LoginPage />} />
      <Route path="/confirma-tu-email" element={<ShowState />} />
    </Routes>,
    [{ pathname: "/iniciar-sesion", state: notice ? { notice } : null }]
  );
  await act(async () => {
    await Promise.resolve();
  });
  return result;
};

const fill = async (email: string, password: string): Promise<void> => {
  const user = userEvent.setup();
  if (email !== "") await user.type(screen.getByLabelText("Email"), email);
  if (password !== "") await user.type(screen.getByLabelText("Contraseña"), password);
  await user.click(screen.getByRole("button", { name: "Entrar" }));
};

const getCard = (): HTMLElement => {
  const card = document.querySelector<HTMLElement>(".auth-card");
  if (!card) throw new Error("sin tarjeta");
  return card;
};

const expectInCard = (title: string): void => {
  const card = getCard();
  expect(within(card).getByRole("heading", { level: 1, name: title })).toBeInTheDocument();
  expect(within(card).getByText("Guantera").tagName).toBe("P");
  expect(within(card).getByText("Tu libreta de services, siempre a mano.")).toBeInTheDocument();
};

describe("LoginPage", () => {
  describe("card (FR-006)", () => {
    it("should show the page inside the card with Guantera, the tagline and its title", async () => {
      await renderPage();
      expectInCard("Iniciá sesión");
      expect(getCard()).toContainElement(screen.getByLabelText("Email"));
      expect(screen.getByRole("button", { name: "Entrar" })).toHaveClass("action--primary");
    });

    it("should keep the messages of v2 inside the card", async () => {
      await renderPage("sessionClosed");
      expect(getCard()).toContainElement(
        screen.getByText("Tu sesión se cerró. Iniciá sesión de nuevo.")
      );
    });

    it("should have the links of RN5 as links inside the card", async () => {
      await renderPage();
      for (const name of ["Crear una cuenta", "Me olvidé la contraseña"]) {
        expect(within(getCard()).getByRole("link", { name })).toBeInTheDocument();
      }
    });
  });

  beforeEach(() => {
    mockedVehicles.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
  });

  it("should focus the heading and configure the fields", async () => {
    await renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Iniciá sesión" })).toHaveFocus();
    const email = screen.getByLabelText("Email");
    expect(email).toHaveAttribute("type", "text");
    expect(email).toHaveAttribute("inputmode", "email");
    expect(email).toHaveAttribute("autocomplete", "username");
    expect(email).toHaveAttribute("autocapitalize", "none");
    expect(email).toHaveAttribute("autocorrect", "off");
    expect(email).toHaveAttribute("spellcheck", "false");
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("autocomplete", "current-password");
  });

  it("should have links to create an account and recover the password", async () => {
    await renderPage();
    expect(screen.getByRole("link", { name: "Crear una cuenta" })).toHaveAttribute(
      "href",
      "/crear-cuenta"
    );
    expect(screen.getByRole("link", { name: "Me olvidé la contraseña" })).toHaveAttribute(
      "href",
      "/recuperar-contrasena"
    );
  });

  it("should show sessionClosed in an alert", async () => {
    await renderPage("sessionClosed");
    expect(
      screen.getByText("Tu sesión se cerró. Iniciá sesión de nuevo.").parentElement
    ).toHaveAttribute("role", "alert");
  });

  it("should draw circle-alert before sessionClosed (escenario 8)", async () => {
    await renderPage("sessionClosed");
    const notice = screen.getByText("Tu sesión se cerró. Iniciá sesión de nuevo.").parentElement;
    expectAlertMessage(notice, "login-page__notice", "login-page__notice--error");
  });

  it.each([
    ["passwordReset", "Listo. Ya podés entrar con tu contraseña nueva."],
    ["accountDeleted", "Tu cuenta fue eliminada."],
  ] as const)("should show %s in a status, without an icon (CL16, RN2)", async (notice, text) => {
    await renderPage(notice);
    expect(screen.getByText(text)).toHaveAttribute("role", "status");
    expectNoIcon(screen.getByText(text));
  });

  it("should keep the alert region empty without a message", async () => {
    const { container } = await renderPage();
    expect(container.querySelector(".login-page__alert")).toBeEmptyDOMElement();
  });

  it("should not draw icons in Entrar, the links nor Guantera (RN2)", async () => {
    await renderPage();
    expectNoIcon(
      screen.getByRole("button", { name: "Entrar" }),
      screen.getByRole("link", { name: "Crear una cuenta" }),
      screen.getByRole("link", { name: "Me olvidé la contraseña" }),
      screen.getByText("Guantera")
    );
  });

  it("should show both required messages at once and focus the email", async () => {
    await renderPage();
    await fill("", "");
    expect(screen.getByText("Ingresá tu email.")).toBeInTheDocument();
    expect(screen.getByText("Ingresá tu contraseña.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveFocus();
    expect(mockedAccounts.login).not.toHaveBeenCalled();
  });

  it("should reject an invalid email", async () => {
    await renderPage();
    await fill("ana@mail", "auto1234");
    expect(screen.getByText("El email no es válido.")).toBeInTheDocument();
    expect(mockedAccounts.login).not.toHaveBeenCalled();
  });

  it("should not check the length of the password and send the normalized email", async () => {
    mockedAccounts.login.mockResolvedValue(apiHttpError(401, { code: "invalidCredentials" }));
    await renderPage();
    await fill(" Ana@Mail.com ", "auto123");
    expect(mockedAccounts.login).toHaveBeenCalledWith("ana@mail.com", "auto123");
  });

  it("should load the account and go to / on 200", async () => {
    mockedAccounts.login.mockResolvedValue(apiOk({ email: "ana@mail.com" }));
    await renderPage();
    mockedVehicles.getMe.mockResolvedValue(apiOk(createMockMe()));
    await fill("ana@mail.com", "auto1234");
    expect(await screen.findByText("inicio")).toBeInTheDocument();
    expect(mockedVehicles.getMe).toHaveBeenCalledTimes(2);
  });

  it.each([
    ["invalidCredentials", "Email o contraseña incorrectos."],
    ["tooManyAttempts", "Demasiados intentos. Probá de nuevo en 15 minutos."],
  ] as const)("should show %s in the alert and keep the password", async (code, text) => {
    mockedAccounts.login.mockResolvedValue(
      apiHttpError(code === "invalidCredentials" ? 401 : 429, { code })
    );
    await renderPage();
    await fill("ana@mail.com", "auto1234");
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(text);
    });
    expectAlertRegion(screen.getByRole("alert"), text);
    expect(screen.getByLabelText("Contraseña")).toHaveValue("auto1234");
  });

  it("should go to the confirmation page with emailNotConfirmed", async () => {
    mockedAccounts.login.mockResolvedValue(
      apiHttpError(403, { code: "emailNotConfirmed", email: "ana@mail.com" })
    );
    await renderPage();
    await fill("ana@mail.com", "auto1234");
    expect(
      await screen.findByText('confirmá {"email":"ana@mail.com","confirm":"pending"}')
    ).toBeInTheDocument();
  });

  it("should show saveError without connection", async () => {
    mockedAccounts.login.mockResolvedValue(apiNetworkError());
    await renderPage();
    await fill("ana@mail.com", "auto1234");
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
      );
    });
  });

  it("should show Entrando… and send only one request", async () => {
    const pending = deferred<ApiResult<{ email: string }>>();
    mockedAccounts.login.mockReturnValue(pending.promise);
    const { container } = await renderPage();
    await fill("ana@mail.com", "auto1234");
    const user = userEvent.setup();
    const button = screen.getByRole("button", { name: "Entrando…" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    await user.click(button);
    expect(mockedAccounts.login).toHaveBeenCalledTimes(1);
    expect(await axe(container)).toHaveNoViolations();
    await act(async () => {
      pending.resolve(apiNetworkError());
      await pending.promise;
    });
  });

  it("should have no accessibility violations", async () => {
    const { container } = await renderPage("sessionClosed");
    expect(await axe(container)).toHaveNoViolations();
  });
});
