import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { Route, Routes } from "react-router";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";
import type { RouteState } from "@/types/app";

import ConfirmEmailPage from "@/pages/ConfirmEmailPage/ConfirmEmailPage";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { expectAlertRegion, expectNoIcon } from "@tests/__mocks__/icon.mock";
import { renderWithProvider } from "@tests/__mocks__/render.mock";
import { apiHttpError, apiNetworkError, apiOk, deferred } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");
jest.mock("@/services/accountService");

const mockedVehicles = jest.mocked(VehicleService);
const mockedAccounts = jest.mocked(AccountService);

const renderPage = async (state: RouteState | null): Promise<RenderResult> => {
  const result = renderWithProvider(
    <Routes>
      <Route path="/iniciar-sesion" element={<p>inicio de sesión</p>} />
      <Route path="/confirma-tu-email" element={<ConfirmEmailPage />} />
    </Routes>,
    [{ pathname: "/confirma-tu-email", state }]
  );
  await act(async () => {
    await Promise.resolve();
  });
  return result;
};

const resend = async (): Promise<void> => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Reenviar el enlace" }));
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

describe("ConfirmEmailPage", () => {
  describe("card (FR-006)", () => {
    it("should show the page inside the card with Guantera, the tagline and its title", async () => {
      await renderPage({ email: "ana@mail.com", confirm: "sent" });
      expectInCard("Confirmá tu email");
      expect(screen.getByRole("button", { name: "Reenviar el enlace" })).toHaveClass(
        "action--primary"
      );
      expect(
        within(getCard()).getByRole("link", { name: "Volver a iniciar sesión" })
      ).toBeInTheDocument();
    });
  });

  beforeEach(() => {
    mockedVehicles.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
  });

  it("should go to /iniciar-sesion without an email in the state", async () => {
    await renderPage(null);
    expect(screen.getByText("inicio de sesión")).toBeInTheDocument();
  });

  it("should show confirmSent when coming from signup", async () => {
    await renderPage({ email: "ana@mail.com", confirm: "sent" });
    expect(screen.getByRole("heading", { level: 1, name: "Confirmá tu email" })).toHaveFocus();
    expect(
      screen.getByText(
        "Te enviamos un enlace a ana@mail.com. Tocalo para entrar a Guantera. Si no lo ves, revisá el correo no deseado."
      ).tagName
    ).toBe("P");
  });

  it("should show confirmPending when coming from the login", async () => {
    await renderPage({ email: "ana@mail.com", confirm: "pending" });
    expect(
      screen.getByText(
        "Todavía no confirmaste tu email. Revisá el enlace que te mandamos a ana@mail.com o pedí uno nuevo."
      )
    ).toBeInTheDocument();
  });

  it("should resend the link and show confirmResent in a status", async () => {
    mockedAccounts.resendConfirmation.mockResolvedValue(apiOk({ email: "ana@mail.com" }, 202));
    await renderPage({ email: "ana@mail.com", confirm: "sent" });
    await resend();
    expect(mockedAccounts.resendConfirmation).toHaveBeenCalledWith("ana@mail.com");
    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        "Te enviamos un enlace nuevo a ana@mail.com."
      );
    });
  });

  it("should show emailRateLimited in the alert", async () => {
    mockedAccounts.resendConfirmation.mockResolvedValue(
      apiHttpError(429, { code: "emailRateLimited" })
    );
    await renderPage({ email: "ana@mail.com", confirm: "sent" });
    await resend();
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Esperá unos minutos para pedir otro enlace."
      );
    });
  });

  it("should keep the alert region empty without a message and draw no icon in Reenviar el enlace (RN2)", async () => {
    const { container } = await renderPage({ email: "ana@mail.com", confirm: "sent" });
    expect(container.querySelector(".confirm-email-page__alert")).toBeEmptyDOMElement();
    expectNoIcon(
      screen.getByRole("button", { name: "Reenviar el enlace" }),
      screen.getByRole("link", { name: "Volver a iniciar sesión" })
    );
  });

  it("should show saveError without connection", async () => {
    mockedAccounts.resendConfirmation.mockResolvedValue(apiNetworkError());
    await renderPage({ email: "ana@mail.com", confirm: "sent" });
    await resend();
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
    const pending = deferred<ApiResult<{ email: string }>>();
    mockedAccounts.resendConfirmation.mockReturnValue(pending.promise);
    await renderPage({ email: "ana@mail.com", confirm: "sent" });
    await resend();
    expect(screen.getByRole("button", { name: "Enviando…" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    await act(async () => {
      pending.resolve(apiNetworkError());
      await pending.promise;
    });
  });

  it("should link back to the login and have no accessibility violations", async () => {
    const { container } = await renderPage({ email: "ana@mail.com", confirm: "sent" });
    expect(screen.getByRole("link", { name: "Volver a iniciar sesión" })).toHaveAttribute(
      "href",
      "/iniciar-sesion"
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
