import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { Route, Routes } from "react-router";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";

import SessionBar from "@/components/SessionBar/SessionBar";

import { AccountRoute } from "@/router/AccountRoute";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { renderWithProvider } from "@tests/__mocks__/render.mock";
import { apiNetworkError, apiOk, createMockMe, deferred } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");
jest.mock("@/services/accountService");

const mockedService = jest.mocked(VehicleService);
const mockedAccounts = jest.mocked(AccountService);

const renderBar = async (): Promise<RenderResult> => {
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
  const result = renderWithProvider(
    <Routes>
      <Route path="/iniciar-sesion" element={<p>inicio de sesión</p>} />
      <Route path="/eliminar-cuenta" element={<p>eliminar cuenta</p>} />
      <Route element={<AccountRoute />}>
        <Route path="/" element={<SessionBar />} />
      </Route>
    </Routes>
  );
  await screen.findByText("Entraste como ana@mail.com");
  return result;
};

const logout = async (): Promise<void> => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
};

describe("SessionBar", () => {
  it("should show the email of the session in a paragraph (FR-012)", async () => {
    await renderBar();
    expect(screen.getByText("Entraste como ana@mail.com").tagName).toBe("P");
  });

  it("should close the session without asking and go to the login with 204", async () => {
    mockedAccounts.logout.mockResolvedValue(apiOk(null, 204));
    await renderBar();
    await logout();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(await screen.findByText("inicio de sesión")).toBeInTheDocument();
    expect(mockedAccounts.logout).toHaveBeenCalledTimes(1);
  });

  it("should keep its text with aria-disabled while waiting and ignore another tap", async () => {
    const pending = deferred<ApiResult<null>>();
    mockedAccounts.logout.mockReturnValue(pending.promise);
    const { container } = await renderBar();
    await logout();
    const button = screen.getByRole("button", { name: "Cerrar sesión" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    await logout();
    expect(mockedAccounts.logout).toHaveBeenCalledTimes(1);
    expect(await axe(container)).toHaveNoViolations();
    await act(async () => {
      pending.resolve(apiNetworkError());
      await pending.promise;
    });
  });

  it("should show saveError without connection and keep the session (R25)", async () => {
    mockedAccounts.logout.mockResolvedValue(apiNetworkError());
    await renderBar();
    await logout();
    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
      );
    });
    expect(screen.getByText("Entraste como ana@mail.com")).toBeInTheDocument();
  });

  it("should have no accessibility violations", async () => {
    const { container } = await renderBar();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should go to /eliminar-cuenta with Eliminar cuenta", async () => {
    await renderBar();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Eliminar cuenta" }));
    expect(await screen.findByText("eliminar cuenta")).toBeInTheDocument();
  });
});
