import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { Route, Routes, useLocation } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";

import SignupPage from "@/pages/SignupPage/SignupPage";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { expectAlertRegion, expectNoIcon } from "@tests/__mocks__/icon.mock";
import { renderWithProvider } from "@tests/__mocks__/render.mock";
import { apiHttpError, apiNetworkError, apiOk, deferred } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");
jest.mock("@/services/accountService");

const mockedVehicles = jest.mocked(VehicleService);
const mockedAccounts = jest.mocked(AccountService);

const ShowState = (): JSX.Element => {
  const location = useLocation();
  return <p>confirmá {JSON.stringify(location.state)}</p>;
};

const renderPage = async (): Promise<RenderResult> => {
  const result = renderWithProvider(
    <Routes>
      <Route path="/crear-cuenta" element={<SignupPage />} />
      <Route path="/confirma-tu-email" element={<ShowState />} />
    </Routes>,
    ["/crear-cuenta"]
  );
  await act(async () => {
    await Promise.resolve();
  });
  return result;
};

const fill = async (email: string, password: string): Promise<void> => {
  const user = userEvent.setup();
  if (email !== "") await user.type(screen.getByLabelText("Email"), email);
  if (password !== "") {
    await user.click(screen.getByLabelText("Contraseña"));
    await user.paste(password);
  }
  await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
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

describe("SignupPage", () => {
  describe("card (FR-006)", () => {
    it("should show the page inside the card with Guantera, the tagline and its title", async () => {
      await renderPage();
      expectInCard("Creá tu cuenta");
      expect(screen.getByRole("button", { name: "Crear cuenta" })).toHaveClass("action--primary");
    });

    it("should keep the line of FR-011 of v2 below Crear cuenta, inside the card", async () => {
      await renderPage();
      const line = screen.getByText(
        "Usamos tu email solo para tu cuenta y para mandarte los enlaces de Guantera. Podés eliminar tu cuenta cuando quieras."
      );
      const button = screen.getByRole("button", { name: "Crear cuenta" });
      expect(getCard()).toContainElement(line);
      expect(button.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("should have Ya tengo cuenta as a link inside the card", async () => {
      await renderPage();
      expect(within(getCard()).getByRole("link", { name: "Ya tengo cuenta" })).toBeInTheDocument();
    });
  });

  beforeEach(() => {
    mockedVehicles.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
  });

  it("should focus the heading and describe the password with the hint", async () => {
    await renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Creá tu cuenta" })).toHaveFocus();
    const password = screen.getByLabelText("Contraseña");
    expect(password).toHaveAttribute("autocomplete", "new-password");
    expect(password).toHaveAccessibleDescription("Entre 8 y 64 caracteres.");
  });

  it("should configure the Email as a text field with the email keyboard (research R14)", async () => {
    await renderPage();
    const email = screen.getByLabelText("Email");
    expect(email).toHaveAttribute("type", "text");
    expect(email).toHaveAttribute("inputmode", "email");
    expect(email).toHaveAttribute("autocomplete", "username");
    expect(email).toHaveAttribute("autocapitalize", "none");
    expect(email).toHaveAttribute("autocorrect", "off");
    expect(email).toHaveAttribute("spellcheck", "false");
  });

  it("should show the privacy notice after the button and link to the login", async () => {
    await renderPage();
    const button = screen.getByRole("button", { name: "Crear cuenta" });
    const privacy = screen.getByText(
      "Usamos tu email solo para tu cuenta y para mandarte los enlaces de Guantera. Podés eliminar tu cuenta cuando quieras."
    );
    expect(button.compareDocumentPosition(privacy) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ya tengo cuenta" })).toHaveAttribute(
      "href",
      "/iniciar-sesion"
    );
  });

  it.each([
    ["", "", ["Ingresá tu email.", "Ingresá tu contraseña."]],
    ["ana@mail", "auto1234", ["El email no es válido."]],
    ["ana@mail.com", "auto123", ["La contraseña tiene que tener al menos 8 caracteres."]],
    ["ana@mail.com", "a".repeat(65), ["La contraseña puede tener hasta 64 caracteres."]],
  ])("should validate %p and %p before calling the API", async (email, password, messages) => {
    await renderPage();
    await fill(email, password);
    for (const message of messages) {
      expect(screen.getByText(message)).toBeInTheDocument();
    }
    expect(mockedAccounts.createAccount).not.toHaveBeenCalled();
  });

  it("should keep the 65 characters in the field and focus the first field with error", async () => {
    await renderPage();
    await fill("", "a".repeat(65));
    expect(screen.getByLabelText("Contraseña")).toHaveValue("a".repeat(65));
    expect(screen.getByLabelText("Email")).toHaveFocus();
  });

  it("should accept 64 characters and go to the confirmation page", async () => {
    mockedAccounts.createAccount.mockResolvedValue(apiOk({ email: "ana@mail.com" }, 201));
    await renderPage();
    await fill("Ana@Mail.com", "a".repeat(64));
    expect(mockedAccounts.createAccount).toHaveBeenCalledWith("ana@mail.com", "a".repeat(64));
    expect(
      await screen.findByText('confirmá {"email":"ana@mail.com","confirm":"sent"}')
    ).toBeInTheDocument();
  });

  it("should show emailTaken next to the email (CA4)", async () => {
    mockedAccounts.createAccount.mockResolvedValue(apiHttpError(409, { code: "emailTaken" }));
    await renderPage();
    await fill("ana@mail.com", "auto1234");
    expect(await screen.findByText("Ya existe una cuenta con ese email.")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });

  it("should keep the alert region empty without a message and draw no icon in Crear cuenta (RN2)", async () => {
    const { container } = await renderPage();
    expect(container.querySelector(".signup-page__alert")).toBeEmptyDOMElement();
    expectNoIcon(
      screen.getByRole("button", { name: "Crear cuenta" }),
      screen.getByRole("link", { name: "Ya tengo cuenta" })
    );
  });

  it("should show emailRateLimited in the alert", async () => {
    mockedAccounts.createAccount.mockResolvedValue(apiHttpError(429, { code: "emailRateLimited" }));
    await renderPage();
    await fill("ana@mail.com", "auto1234");
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Esperá unos minutos para pedir otro enlace."
      );
    });
  });

  it("should show the server field errors next to each field", async () => {
    mockedAccounts.createAccount.mockResolvedValue(
      apiHttpError(400, { code: "invalidFields", fields: { password: "passwordTooShort" } })
    );
    await renderPage();
    await fill("ana@mail.com", "auto1234");
    expect(
      await screen.findByText("La contraseña tiene que tener al menos 8 caracteres.")
    ).toBeInTheDocument();
  });

  it("should show saveError without connection", async () => {
    mockedAccounts.createAccount.mockResolvedValue(apiNetworkError());
    await renderPage();
    await fill("ana@mail.com", "auto1234");
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
      );
    });
    expectAlertRegion(
      screen.getByRole("alert"),
      "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
    );
  });

  it("should show Creando cuenta… and send only one request", async () => {
    const pending = deferred<ApiResult<{ email: string }>>();
    mockedAccounts.createAccount.mockReturnValue(pending.promise);
    const { container } = await renderPage();
    await fill("ana@mail.com", "auto1234");
    const user = userEvent.setup();
    const button = screen.getByRole("button", { name: "Creando cuenta…" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    await user.click(button);
    expect(mockedAccounts.createAccount).toHaveBeenCalledTimes(1);
    expect(await axe(container)).toHaveNoViolations();
    await act(async () => {
      pending.resolve(apiNetworkError());
      await pending.promise;
    });
  });

  it("should have no accessibility violations", async () => {
    const { container } = await renderPage();
    expect(await axe(container)).toHaveNoViolations();
  });
});
