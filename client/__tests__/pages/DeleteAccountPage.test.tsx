import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { GuanteraRouter } from "@/router/GuanteraRouter";

import { AddressProbe } from "@tests/__mocks__/addressProbe.mock";
import { expectAlertMessage, expectNoIcon } from "@tests/__mocks__/icon.mock";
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

const renderPage = async (
  entries: string[] = ["/profile", "/profile/delete-account"]
): Promise<RenderResult> => {
  mockedVehicles.getMe.mockResolvedValue(apiOk(createMockMe()));
  mockedAccounts.getProfile.mockResolvedValue(apiOk({ email: "ana@mail.com", pendingEmail: null }));
  const result = renderWithProvider(
    <>
      <GuanteraRouter />
      <AddressProbe />
    </>,
    entries
  );
  await screen.findByRole("dialog", { name: "Eliminar tu cuenta" });
  await screen.findByRole("region", { name: "Email" });
  return result;
};

const expectBackOnProfile = async (): Promise<void> => {
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  expect(screen.getByTestId("address")).toHaveTextContent(/^\/profile$/);
  expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Eliminar cuenta" })).toHaveFocus();
};

const getWindow = (): HTMLElement => screen.getByRole("dialog", { name: "Eliminar tu cuenta" });

const submit = async (password: string): Promise<void> => {
  const user = userEvent.setup();
  if (password !== "") await user.type(within(getWindow()).getByLabelText("Contraseña"), password);
  await user.click(
    within(getWindow()).getByRole("button", { name: /^Eliminar cuenta$|^Eliminando…$/ })
  );
};

describe("DeleteAccountPage", () => {
  it("should be a window over Mi perfil with the texts of RN8 (escenario 1, FR-008)", async () => {
    await renderPage();
    const window = getWindow();
    expect(
      within(window).getByRole("heading", { level: 2, name: "Eliminar tu cuenta" })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
    const text = within(window).getByText(
      /^Se borran tu email, tus vehículos y todos sus services\./
    );
    expect(text).toHaveTextContent(
      "Se borran tu email, tus vehículos y todos sus services. No se puede deshacer. Si querés una copia, descargá la libreta de cada vehículo antes."
    );
    expect(within(text).getByText("No se puede deshacer.").tagName).toBe("STRONG");
  });

  it("should have Contraseña with the focus and the eye inside", async () => {
    await renderPage();
    const input = within(getWindow()).getByLabelText("Contraseña");
    expect(input).toHaveFocus();
    expect(input).toHaveAttribute("autocomplete", "current-password");
    expect(
      within(getWindow()).getByRole("button", { name: "Mostrar contraseña" })
    ).toBeInTheDocument();
  });

  it("should have Eliminar cuenta as danger and Cancelar as secondary", async () => {
    await renderPage();
    expect(within(getWindow()).getByRole("button", { name: "Eliminar cuenta" })).toHaveClass(
      "action--danger"
    );
    expect(within(getWindow()).getByRole("button", { name: "Cancelar" })).toHaveClass(
      "action--secondary"
    );
  });

  it.each([
    ["coming from Mi perfil", ["/profile", "/profile/delete-account"]],
    ["opened directly", ["/profile/delete-account"]],
  ])(
    "should go back to /profile without calling the API with Cancelar, %s, with the focus on Eliminar cuenta (escenario 2, CA28)",
    async (_case, entries) => {
      await renderPage(entries);
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: "Cancelar" }));
      await expectBackOnProfile();
      expect(mockedAccounts.deleteAccount).not.toHaveBeenCalled();
    }
  );

  it.each([
    ["coming from Mi perfil", ["/profile", "/profile/delete-account"]],
    ["opened directly", ["/profile/delete-account"]],
  ])(
    "should go back to /profile with Escape, %s, with the focus on Eliminar cuenta (CA28)",
    async (_case, entries) => {
      await renderPage(entries);
      fireEvent(getWindow(), new Event("cancel", { cancelable: true }));
      await expectBackOnProfile();
      expect(mockedAccounts.deleteAccount).not.toHaveBeenCalled();
    }
  );

  it("should ask for the password when it is empty", async () => {
    await renderPage();
    await submit("");
    expect(screen.getByText("Ingresá tu contraseña.")).toBeInTheDocument();
    expect(mockedAccounts.deleteAccount).not.toHaveBeenCalled();
  });

  it("should end the session and show accountDeleted in L1 (escenario 4)", async () => {
    mockedAccounts.deleteAccount.mockResolvedValue(apiOk(null, 204));
    await renderPage();
    await submit("auto1234");
    expect(mockedAccounts.deleteAccount).toHaveBeenCalledWith("auto1234");
    expect(await screen.findByText("Tu cuenta fue eliminada.")).toHaveAttribute("role", "status");
    expect(screen.getByRole("heading", { level: 1, name: "Iniciá sesión" })).toBeInTheDocument();
  });

  it("should show wrongPassword next to the field (escenario 3)", async () => {
    mockedAccounts.deleteAccount.mockResolvedValue(apiHttpError(403, { code: "wrongPassword" }));
    await renderPage();
    await submit("mala1234");
    expect(await screen.findByText("La contraseña es incorrecta.")).toBeInTheDocument();
    expect(within(getWindow()).getByLabelText("Contraseña")).toHaveAttribute(
      "aria-invalid",
      "true"
    );
  });

  it("should show tooManyAttempts in the alert (CL30)", async () => {
    mockedAccounts.deleteAccount.mockResolvedValue(apiHttpError(429, { code: "tooManyAttempts" }));
    await renderPage();
    await submit("auto1234");
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Demasiados intentos. Probá de nuevo en 15 minutos."
      );
    });
    expectAlertMessage(screen.getByRole("alert"), "window__alert");
  });

  it("should not draw icons in the title, the red button nor Cancelar (RN2)", async () => {
    await renderPage();
    expectNoIcon(
      within(getWindow()).getByRole("heading", { name: "Eliminar tu cuenta" }),
      within(getWindow()).getByRole("button", { name: "Eliminar cuenta" }),
      within(getWindow()).getByRole("button", { name: "Cancelar" })
    );
  });

  it.each([
    ["without connection", apiNetworkError<null>()],
    ["with unavailable", apiNetworkError<null>()],
  ])("should show saveError %s", async (_case, failure) => {
    mockedAccounts.deleteAccount.mockResolvedValue(failure);
    await renderPage();
    await submit("auto1234");
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
      );
    });
  });

  it("should show Eliminando… and send only one request", async () => {
    const pending = deferred<ApiResult<null>>();
    mockedAccounts.deleteAccount.mockReturnValue(pending.promise);
    const { container } = await renderPage();
    await submit("auto1234");
    const user = userEvent.setup();
    const button = within(getWindow()).getByRole("button", { name: "Eliminando…" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    await user.click(button);
    expect(mockedAccounts.deleteAccount).toHaveBeenCalledTimes(1);
    const close = within(getWindow()).getByRole("button", { name: "Cerrar" });
    expect(close).toHaveAttribute("aria-disabled", "true");
    await user.click(close);
    expect(getWindow()).toBeInTheDocument();
    expect(screen.getByTestId("address")).toHaveTextContent(/^\/profile\/delete-account$/);
    expect(await axe(container)).toHaveNoViolations();
    await act(async () => {
      pending.resolve(apiNetworkError());
      await pending.promise;
    });
  });

  it("should close with the X, back to /profile with the focus on Eliminar cuenta (CA13)", async () => {
    await renderPage();
    const user = userEvent.setup();
    await user.click(within(getWindow()).getByRole("button", { name: "Cerrar" }));
    await expectBackOnProfile();
  });

  it("should have no accessibility violations", async () => {
    const { container } = await renderPage();
    expect(await axe(container)).toHaveNoViolations();
  });
});
