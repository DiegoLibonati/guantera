import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";
import type { Me } from "@/types/app";

import AppHeader from "@/components/AppHeader/AppHeader";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { expectAlertMessage } from "@tests/__mocks__/icon.mock";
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

const mockedService = jest.mocked(VehicleService);
const mockedAccounts = jest.mocked(AccountService);

const renderHeader = async (): Promise<RenderResult> => {
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
  const result = renderWithProvider(<AppHeader />);
  await screen.findByRole("button", { name: "Menú de la cuenta" });
  return result;
};

const logout = async (user: ReturnType<typeof userEvent.setup>): Promise<void> => {
  await user.click(screen.getByRole("button", { name: "Menú de la cuenta" }));
  await user.click(await screen.findByRole("menuitem", { name: "Cerrar sesión" }));
};

describe("AppHeader", () => {
  it("should be a banner with Guantera as a link to /vehicles (FR-002)", async () => {
    await renderHeader();
    const brand = screen.getByRole("link", { name: "Guantera" });
    expect(brand).toHaveAttribute("href", "/vehicles");
    expect(screen.getByRole("banner")).toContainElement(brand);
  });

  it("should show the account button instead of the email and Cerrar sesión (CA1)", async () => {
    await renderHeader();
    expect(screen.getByRole("button", { name: "Menú de la cuenta" })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    expect(screen.getByText("ana@mail.com")).not.toBeVisible();
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument();
    expect(screen.queryByText(/Entraste como/)).not.toBeInTheDocument();
  });

  it("should close the session from the menu without asking with 204 (FR-003)", async () => {
    mockedAccounts.logout.mockResolvedValue(apiOk(null, 204));
    await renderHeader();
    const user = userEvent.setup();

    await logout(user);

    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Menú de la cuenta" })).not.toBeInTheDocument();
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("ana@mail.com")).not.toBeInTheDocument();
    expect(mockedAccounts.logout).toHaveBeenCalledTimes(1);
  });

  it("should call logout once with two taps on Cerrar sesión while waiting", async () => {
    const pending = deferred<ApiResult<null>>();
    mockedAccounts.logout.mockReturnValue(pending.promise);
    await renderHeader();
    const user = userEvent.setup();

    await logout(user);
    await waitFor(() => {
      expect(mockedAccounts.logout).toHaveBeenCalledTimes(1);
    });
    await logout(user);

    expect(mockedAccounts.logout).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve(apiNetworkError());
      await pending.promise;
    });
  });

  it("should close the menu, show saveError below the bar and keep the session without connection (CL27)", async () => {
    mockedAccounts.logout.mockResolvedValue(apiNetworkError());
    const { container } = await renderHeader();
    const user = userEvent.setup();

    await logout(user);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No se pudo guardar. Revisá tu conexión e intentá de nuevo.");
    expect(container.querySelector(".app-header__bar")).not.toContainElement(alert);
    expectAlertMessage(alert, "app-header__alert");
    const button = screen.getByRole("button", { name: "Menú de la cuenta" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should show only Guantera while the session is being resolved", () => {
    const pending = deferred<ApiResult<Me>>();
    mockedService.getMe.mockReturnValue(pending.promise);
    renderWithProvider(<AppHeader />);
    expect(screen.getByRole("link", { name: "Guantera" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Menú de la cuenta" })).not.toBeInTheDocument();
    expect(screen.queryByText("ana@mail.com")).not.toBeInTheDocument();
  });

  it("should not show the account button without a session", async () => {
    mockedService.getMe.mockResolvedValue(apiHttpError(401, { code: "noSession" }));
    renderWithProvider(<AppHeader />);
    await waitFor(() => {
      expect(mockedService.getMe).toHaveBeenCalled();
    });
    expect(await screen.findByRole("link", { name: "Guantera" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Menú de la cuenta" })).not.toBeInTheDocument();
  });

  it("should have no accessibility violations with the menu closed", async () => {
    const { container } = await renderHeader();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should have no accessibility violations with the menu open", async () => {
    const { container } = await renderHeader();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Menú de la cuenta" }));
    await screen.findByRole("menu");
    expect(await axe(container)).toHaveNoViolations();
  });
});
