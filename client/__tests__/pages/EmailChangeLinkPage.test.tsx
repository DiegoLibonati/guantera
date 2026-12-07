import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult, EmailResponse } from "@/types/api";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { expectNoIcon } from "@tests/__mocks__/icon.mock";
import { renderAppStrict } from "@tests/__mocks__/render.mock";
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

const TOKEN = "9MM9_hU-g1JCED4h8TLdG9cGyRvmI0RXZtvF2y0ud0c";

const renderPage = (): RenderResult => {
  mockedVehicles.getMe.mockResolvedValue(apiOk(createMockMe()));
  return renderAppStrict([`/confirmar-nuevo-email/${TOKEN}`]);
};

const getCard = (): HTMLElement => {
  const card = document.querySelector<HTMLElement>(".auth-card");
  if (!card) throw new Error("sin tarjeta");
  return card;
};

const findTitle = (name: string): Promise<HTMLElement> =>
  screen.findByRole("heading", { level: 1, name });

const expectContinue = (): void => {
  const link = screen.getByRole("link", { name: "Continuar" });
  expect(link).toHaveAttribute("href", "/perfil");
  expect(link).toHaveClass("action", "action--primary");
  expectNoIcon(
    link,
    screen.getByText("Guantera"),
    screen.getByText("Tu libreta de services, siempre a mano.")
  );
};

const expectStateIcon = (iconClass: string): void => {
  expect(getCard().querySelector(`.auth-card__state svg.${iconClass}`)).toHaveClass(
    "icon",
    "icon--state"
  );
};

describe("EmailChangeLinkPage", () => {
  it("should show the gray block and Cargando… while it waits, asking once per token with StrictMode", async () => {
    const pending = deferred<ApiResult<EmailResponse>>();
    mockedAccounts.confirmEmailChange.mockReturnValue(pending.promise);
    const { container } = renderPage();

    expect(getCard().querySelector(".auth-card__skeleton")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
    expect(mockedAccounts.confirmEmailChange).toHaveBeenCalledTimes(1);
    expect(mockedAccounts.confirmEmailChange).toHaveBeenCalledWith(TOKEN);
    expect(await axe(container)).toHaveNoViolations();

    await act(async () => {
      pending.resolve(apiOk({ email: "ana.perez@mail.com" }));
      await pending.promise;
    });
    expect(mockedAccounts.confirmEmailChange).toHaveBeenCalledTimes(1);
  });

  it("should show Email actualizado with the new email and Continuar, with the focus on the title (CA15)", async () => {
    mockedAccounts.confirmEmailChange.mockResolvedValue(apiOk({ email: "ana.perez@mail.com" }));
    const { container } = renderPage();

    const title = await findTitle("Email actualizado");

    expect(title).toHaveFocus();
    expectStateIcon("lucide-mail-check");
    expect(screen.getByText("Desde ahora entrás con ana.perez@mail.com.")).toBeInTheDocument();
    expectContinue();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should not change the email of the session nor ask for it again (CL15)", async () => {
    mockedAccounts.confirmEmailChange.mockResolvedValue(apiOk({ email: "ana.perez@mail.com" }));
    renderPage();
    await waitFor(() => {
      expect(mockedVehicles.getMe).toHaveBeenCalled();
    });
    const calls = mockedVehicles.getMe.mock.calls.length;

    await findTitle("Email actualizado");

    expect(mockedVehicles.getMe).toHaveBeenCalledTimes(calls);
    expect(mockedAccounts.getProfile).not.toHaveBeenCalled();
  });

  it.each([
    ["410 linkExpired", apiHttpError<EmailResponse>(410, { code: "linkExpired" })],
    ["400 invalidPayload", apiHttpError<EmailResponse>(400, { code: "invalidPayload" })],
  ])("should show Este enlace ya no sirve with %s (CA18, RN6)", async (_case, failure) => {
    mockedAccounts.confirmEmailChange.mockResolvedValue(failure);
    const { container } = renderPage();

    expect(await findTitle("Este enlace ya no sirve")).toHaveFocus();
    expectStateIcon("lucide-link-2-off");
    expect(
      screen.getByText("Venció o ya se usó. Pedí el cambio de nuevo desde Mi perfil.")
    ).toBeInTheDocument();
    expectContinue();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should show No se pudo cambiar el email with 409 emailTaken (CA19)", async () => {
    mockedAccounts.confirmEmailChange.mockResolvedValue(apiHttpError(409, { code: "emailTaken" }));
    const { container } = renderPage();

    expect(await findTitle("No se pudo cambiar el email")).toHaveFocus();
    expectStateIcon("lucide-mail-x");
    expect(screen.getByText("Ese email ya lo usa otra cuenta.")).toBeInTheDocument();
    expectContinue();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should show only the title of the state card without connection, and wait and ask again with Reintentar", async () => {
    mockedAccounts.confirmEmailChange.mockResolvedValueOnce(apiNetworkError());
    const pending = deferred<ApiResult<EmailResponse>>();
    mockedAccounts.confirmEmailChange.mockReturnValueOnce(pending.promise);
    const { container } = renderPage();

    const title = await findTitle("No se pudo cargar.");

    expect(title).toHaveFocus();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(getCard().querySelector(".state-card svg.lucide-wifi-off")).toHaveClass("icon--state");
    expect(screen.getByText("Revisá tu conexión.")).toBeInTheDocument();
    const retry = screen.getByRole("button", { name: "Reintentar" });
    expect(retry).toHaveAttribute("id", "email-change-retry");
    expect(retry).toHaveClass("action--secondary");
    expect(screen.queryByRole("link", { name: "Continuar" })).not.toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();

    const user = userEvent.setup();
    await user.click(retry);

    expect(getCard().querySelector(".auth-card__skeleton")).not.toBeNull();
    expect(mockedAccounts.confirmEmailChange).toHaveBeenCalledTimes(2);
    await act(async () => {
      pending.resolve(apiOk({ email: "ana.perez@mail.com" }));
      await pending.promise;
    });
    expect(await findTitle("Email actualizado")).toHaveFocus();
  });
});
