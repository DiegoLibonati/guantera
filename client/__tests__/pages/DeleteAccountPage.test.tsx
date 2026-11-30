import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { renderApp } from "@tests/__mocks__/render.mock";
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

const question =
  "¿Eliminar tu cuenta? Se borran tu email, tus vehículos y todos sus services. No se puede deshacer. Si querés una copia, descargá la libreta de cada vehículo antes.";

const renderPage = async (): Promise<RenderResult> => {
  mockedVehicles.getMe.mockResolvedValue(apiOk(createMockMe()));
  const result = renderApp(["/", "/eliminar-cuenta"]);
  await screen.findByRole("heading", { level: 1, name: "Eliminar cuenta" });
  return result;
};

const submit = async (password: string): Promise<void> => {
  const user = userEvent.setup();
  if (password !== "") await user.type(screen.getByLabelText("Contraseña"), password);
  await user.click(screen.getByRole("button", { name: "Eliminar cuenta" }));
};

describe("DeleteAccountPage", () => {
  it("should focus the heading and show the question, the field and both buttons (escenario 1)", async () => {
    await renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Eliminar cuenta" })).toHaveFocus();
    expect(screen.getByText(question).tagName).toBe("P");
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("autocomplete", "current-password");
    expect(screen.getByRole("button", { name: "Eliminar cuenta" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();
  });

  it("should go back without calling the API with Cancelar (escenario 2)", async () => {
    await renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "Mis vehículos" })
    ).toBeInTheDocument();
    expect(mockedAccounts.deleteAccount).not.toHaveBeenCalled();
  });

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
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("aria-invalid", "true");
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
    const button = screen.getByRole("button", { name: "Eliminando…" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    await user.click(button);
    expect(mockedAccounts.deleteAccount).toHaveBeenCalledTimes(1);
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
