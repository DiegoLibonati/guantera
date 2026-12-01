import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";
import type { Me } from "@/types/app";

import AppHeader from "@/components/AppHeader/AppHeader";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { renderWithProvider } from "@tests/__mocks__/render.mock";
import { apiNetworkError, apiOk, createMockMe, deferred } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");
jest.mock("@/services/accountService");

const mockedService = jest.mocked(VehicleService);
const mockedAccounts = jest.mocked(AccountService);

const renderHeader = async (): Promise<RenderResult> => {
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
  const result = renderWithProvider(<AppHeader />);
  await screen.findByText("ana@mail.com");
  return result;
};

const logout = async (): Promise<void> => {
  const user = userEvent.setup();
  await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
};

describe("AppHeader", () => {
  it("should be a banner with Guantera as a link to / (FR-002)", async () => {
    await renderHeader();
    const brand = screen.getByRole("link", { name: "Guantera" });
    expect(brand).toHaveAttribute("href", "/");
    expect(screen.getByRole("banner")).toContainElement(brand);
  });

  it("should show the email of the account, without Entraste como", async () => {
    await renderHeader();
    expect(screen.getByText("ana@mail.com")).toBeInTheDocument();
    expect(screen.queryByText(/Entraste como/)).not.toBeInTheDocument();
  });

  it("should have Cerrar sesión as a text button", async () => {
    await renderHeader();
    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toHaveClass("action--text");
  });

  it("should close the session without asking with 204", async () => {
    mockedAccounts.logout.mockResolvedValue(apiOk(null, 204));
    await renderHeader();
    await logout();
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument();
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByText("ana@mail.com")).not.toBeInTheDocument();
    expect(mockedAccounts.logout).toHaveBeenCalledTimes(1);
  });

  it("should keep its text with aria-disabled while waiting and ignore another tap", async () => {
    const pending = deferred<ApiResult<null>>();
    mockedAccounts.logout.mockReturnValue(pending.promise);
    await renderHeader();
    await logout();
    const button = screen.getByRole("button", { name: "Cerrar sesión" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    await logout();
    expect(mockedAccounts.logout).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve(apiNetworkError());
      await pending.promise;
    });
  });

  it("should show saveError below the bar without connection and keep the session", async () => {
    mockedAccounts.logout.mockResolvedValue(apiNetworkError());
    const { container } = await renderHeader();
    await logout();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No se pudo guardar. Revisá tu conexión e intentá de nuevo.");
    expect(container.querySelector(".app-header__bar")).not.toContainElement(alert);
    expect(screen.getByText("ana@mail.com")).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should show only Guantera while the session is being resolved", () => {
    const pending = deferred<ApiResult<Me>>();
    mockedService.getMe.mockReturnValue(pending.promise);
    renderWithProvider(<AppHeader />);
    expect(screen.getByRole("link", { name: "Guantera" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cerrar sesión" })).not.toBeInTheDocument();
    expect(screen.queryByText("ana@mail.com")).not.toBeInTheDocument();
  });

  it("should have no accessibility violations", async () => {
    const { container } = await renderHeader();
    expect(await axe(container)).toHaveNoViolations();
  });
});
