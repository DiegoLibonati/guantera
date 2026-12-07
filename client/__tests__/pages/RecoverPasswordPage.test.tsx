import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { Route, Routes } from "react-router";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";

import RecoverPasswordPage from "@/pages/RecoverPasswordPage/RecoverPasswordPage";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { expectAlertRegion, expectNoIcon } from "@tests/__mocks__/icon.mock";
import { renderWithProvider } from "@tests/__mocks__/render.mock";
import { apiHttpError, apiNetworkError, apiOk, deferred } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");
jest.mock("@/services/accountService");

const mockedVehicles = jest.mocked(VehicleService);
const mockedAccounts = jest.mocked(AccountService);

const resetRequested =
  "Si existe una cuenta con ese email, te enviamos un enlace para crear una contraseña nueva.";

const renderPage = async (): Promise<RenderResult> => {
  const result = renderWithProvider(
    <Routes>
      <Route path="/recuperar-contrasena" element={<RecoverPasswordPage />} />
    </Routes>,
    ["/recuperar-contrasena"]
  );
  await act(async () => {
    await Promise.resolve();
  });
  return result;
};

const submit = async (email: string): Promise<void> => {
  const user = userEvent.setup();
  if (email !== "") await user.type(screen.getByLabelText("Email"), email);
  await user.click(screen.getByRole("button", { name: "Enviar enlace" }));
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

describe("RecoverPasswordPage", () => {
  describe("card (FR-006)", () => {
    it("should show the page inside the card with Guantera, the tagline and its title", async () => {
      await renderPage();
      expectInCard("Recuperá tu contraseña");
      expect(screen.getByRole("button", { name: "Enviar enlace" })).toHaveClass("action--primary");
      expect(
        within(getCard()).getByRole("link", { name: "Volver a iniciar sesión" })
      ).toBeInTheDocument();
    });
  });

  beforeEach(() => {
    mockedVehicles.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
  });

  it("should focus the heading, configure the email and link back to the login", async () => {
    await renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Recuperá tu contraseña" })).toHaveFocus();
    const email = screen.getByLabelText("Email");
    expect(email).toHaveAttribute("type", "text");
    expect(email).toHaveAttribute("inputmode", "email");
    expect(email).toHaveAttribute("autocomplete", "username");
    expect(email).toHaveAttribute("autocapitalize", "none");
    expect(email).toHaveAttribute("autocorrect", "off");
    expect(email).toHaveAttribute("spellcheck", "false");
    expect(screen.getByRole("link", { name: "Volver a iniciar sesión" })).toHaveAttribute(
      "href",
      "/iniciar-sesion"
    );
  });

  it.each([
    ["", "Ingresá tu email."],
    ["ana@mail", "El email no es válido."],
  ])("should validate %p before calling the API", async (email, message) => {
    await renderPage();
    await submit(email);
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(mockedAccounts.requestPasswordReset).not.toHaveBeenCalled();
  });

  it("should show resetRequested in a status and keep the form to ask again (CL3)", async () => {
    mockedAccounts.requestPasswordReset.mockResolvedValue(apiOk(null, 202));
    await renderPage();
    await submit("Ana@Mail.com");
    expect(mockedAccounts.requestPasswordReset).toHaveBeenCalledWith("ana@mail.com");
    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(resetRequested);
    });
    expect(screen.getByRole("button", { name: "Enviar enlace" })).toBeInTheDocument();
  });

  it("should keep the alert region empty without a message and draw no icon in Enviar enlace (RN2)", async () => {
    const { container } = await renderPage();
    expect(container.querySelector(".recover-password-page__alert")).toBeEmptyDOMElement();
    expectNoIcon(
      screen.getByRole("button", { name: "Enviar enlace" }),
      screen.getByRole("link", { name: "Volver a iniciar sesión" })
    );
  });

  it("should show saveError without connection", async () => {
    mockedAccounts.requestPasswordReset.mockResolvedValue(apiNetworkError());
    await renderPage();
    await submit("ana@mail.com");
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

  it("should show Enviando… while waiting", async () => {
    const pending = deferred<ApiResult<null>>();
    mockedAccounts.requestPasswordReset.mockReturnValue(pending.promise);
    await renderPage();
    await submit("ana@mail.com");
    expect(screen.getByRole("button", { name: "Enviando…" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    await act(async () => {
      pending.resolve(apiOk(null, 202));
      await pending.promise;
    });
  });

  it("should have no accessibility violations", async () => {
    const { container } = await renderPage();
    expect(await axe(container)).toHaveNoViolations();
  });
});
