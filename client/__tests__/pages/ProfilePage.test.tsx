import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";
import type { Profile } from "@/types/app";

import AccountService from "@/services/accountService";
import VehicleService from "@/services/vehicleService";

import { expectNoAnnouncedIcon, expectNoIcon } from "@tests/__mocks__/icon.mock";
import { renderApp, renderAppStrict } from "@tests/__mocks__/render.mock";
import { apiNetworkError, apiOk, createMockMe, deferred } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");
jest.mock("@/services/accountService");

const mockedVehicles = jest.mocked(VehicleService);
const mockedAccounts = jest.mocked(AccountService);

const PROFILE: Profile = { email: "ana@mail.com", pendingEmail: null };

const signedIn = (): void => {
  mockedVehicles.getMe.mockResolvedValue(apiOk(createMockMe()));
};

const renderPage = async (
  profile: Profile = PROFILE,
  entries: string[] = ["/profile"]
): Promise<RenderResult> => {
  signedIn();
  mockedAccounts.getProfile.mockResolvedValue(apiOk(profile));
  const result = renderApp(entries);
  await screen.findByRole("heading", { level: 2, name: "Email" });
  return result;
};

const getMain = (): HTMLElement => screen.getByRole("main");

const expectInOrder = (elements: HTMLElement[]): void => {
  elements.slice(1).forEach((element, index) => {
    const previous = elements[index]!;
    expect(previous.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING
    );
  });
};

describe("ProfilePage", () => {
  describe("loading", () => {
    it("should show Mis vehículos, the title and the gray blocks, without the picture nor the cards (FR-013)", async () => {
      signedIn();
      const pending = deferred<ApiResult<Profile>>();
      mockedAccounts.getProfile.mockReturnValue(pending.promise);
      const { container } = renderApp(["/profile"]);

      await screen.findByRole("heading", { level: 1, name: "Mi perfil" });

      expect(within(getMain()).getByRole("link", { name: /Mis vehículos/ })).toBeInTheDocument();
      expect(within(getMain()).getByRole("status")).toHaveTextContent("Cargando…");
      expect(container.querySelector(".profile-skeleton")).not.toBeNull();
      expect(getMain().querySelector(".avatar")).toBeNull();
      expect(screen.queryByRole("heading", { level: 2 })).not.toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("ready", () => {
    it("should follow the order of CA9", async () => {
      await renderPage();
      const main = getMain();
      const back = within(main).getByRole("link", { name: /Mis vehículos/ });
      const heading = screen.getByRole("heading", { level: 1, name: "Mi perfil" });
      const avatar = main.querySelector<HTMLElement>(".avatar--profile")!;
      const emailSection = screen.getByRole("region", { name: "Email" });
      const passwordSection = screen.getByRole("region", { name: "Contraseña" });
      const deleteLink = screen.getByRole("link", { name: "Eliminar cuenta" });
      expect(avatar).toHaveAttribute("aria-hidden", "true");
      expectInOrder([back, heading, avatar, emailSection, passwordSection, deleteLink]);
    });

    it("should show the email next to the picture in a paragraph", async () => {
      await renderPage();
      const identity = getMain().querySelector(".profile-page__identity")!;
      expect(identity.querySelector(".avatar--profile")).not.toBeNull();
      const email = within(identity as HTMLElement).getByText("ana@mail.com");
      expect(email.tagName).toBe("P");
    });

    it("should have the Email card with its title, the email, an empty status and Cambiar email", async () => {
      await renderPage();
      const section = screen.getByRole("region", { name: "Email" });
      expect(section.tagName).toBe("SECTION");
      expect(within(section).getByRole("heading", { level: 2, name: "Email" })).toBeInTheDocument();
      expect(within(section).getByText("ana@mail.com").tagName).toBe("P");
      expect(within(section).getByRole("status")).toBeEmptyDOMElement();
      const change = within(section).getByRole("link", { name: "Cambiar email" });
      expect(change).toHaveAttribute("id", "change-email");
      expect(change).toHaveAttribute("href", "/profile/email");
      expect(change).toHaveClass("action", "action--secondary");
    });

    it("should have the Contraseña card with its title and Cambiar contraseña", async () => {
      await renderPage();
      const section = screen.getByRole("region", { name: "Contraseña" });
      expect(section.tagName).toBe("SECTION");
      expect(
        within(section).getByRole("heading", { level: 2, name: "Contraseña" })
      ).toBeInTheDocument();
      const change = within(section).getByRole("link", { name: "Cambiar contraseña" });
      expect(change).toHaveAttribute("id", "change-password");
      expect(change).toHaveAttribute("href", "/profile/password");
      expect(change).toHaveClass("action", "action--secondary");
    });

    it("should end with Eliminar cuenta as danger text (FR-005)", async () => {
      await renderPage();
      const deleteLink = screen.getByRole("link", { name: "Eliminar cuenta" });
      expect(deleteLink).toHaveAttribute("id", "delete-account");
      expect(deleteLink).toHaveAttribute("href", "/profile/delete-account");
      expect(deleteLink).toHaveClass("action", "action--dangerText");
      expect(deleteLink.closest(".profile-page__footer")).not.toBeNull();
    });

    it("should have no primary button and nothing to change the picture (RN9, CA13)", async () => {
      await renderPage();
      const main = getMain();
      expect(main.querySelector(".action--primary")).toBeNull();
      expect(main.querySelector("input")).toBeNull();
      expect(within(main).queryByRole("button")).not.toBeInTheDocument();
    });

    it.each([
      ["#change-email", "Cambiar email", "lucide-pencil"],
      ["#change-password", "Cambiar contraseña", "lucide-pencil"],
      ["#delete-account", "Eliminar cuenta", "lucide-trash-2"],
    ])("should draw the icon of %s before its text (CA16)", async (selector, name, iconClass) => {
      await renderPage();
      const link = getMain().querySelector<HTMLElement>(selector);
      const icon = link?.firstElementChild;
      expect(icon?.tagName.toLowerCase()).toBe("svg");
      expect(icon).toHaveClass("icon", "icon--control", "action__icon", iconClass);
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(link).toBe(screen.getByRole("link", { name }));
      expect(link).toHaveTextContent(new RegExp(`^${name}$`));
    });

    it("should not draw icons in the h1, the titles of the cards nor the email (RN2)", async () => {
      await renderPage();
      expectNoIcon(
        screen.getByRole("heading", { level: 1, name: "Mi perfil" }),
        screen.getByRole("heading", { level: 2, name: "Email" }),
        screen.getByRole("heading", { level: 2, name: "Contraseña" }),
        ...screen.getAllByText("ana@mail.com")
      );
    });

    it("should focus the heading", async () => {
      await renderPage();
      expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toHaveFocus();
    });

    it("should keep the exact names of Cambiar email, Cambiar contraseña and Eliminar cuenta, announcing no icon (FR-007)", async () => {
      const { container } = await renderPage();
      expect(document.getElementById("change-email")).toHaveAccessibleName("Cambiar email");
      expect(document.getElementById("change-password")).toHaveAccessibleName("Cambiar contraseña");
      expect(document.getElementById("delete-account")).toHaveAccessibleName("Eliminar cuenta");
      expectNoAnnouncedIcon(container);
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("with a pending change", () => {
    const pending: Profile = { email: "ana@mail.com", pendingEmail: "ana.perez@mail.com" };

    it("should say it in the status of the Email card (RN4)", async () => {
      await renderPage(pending);
      const section = screen.getByRole("region", { name: "Email" });
      expect(within(section).getByRole("status")).toHaveTextContent(
        "Te enviamos un enlace a ana.perez@mail.com para confirmar el cambio."
      );
      expectNoIcon(within(section).getByRole("status"));
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderPage(pending);
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("without connection", () => {
    const renderOffline = async (): Promise<RenderResult> => {
      signedIn();
      mockedAccounts.getProfile.mockResolvedValueOnce(apiNetworkError());
      const result = renderApp(["/profile"]);
      await screen.findByText("No se pudo cargar.");
      return result;
    };

    it("should show No se pudo cargar. with Reintentar (FR-013)", async () => {
      await renderOffline();
      expect(screen.getByText("Revisá tu conexión.")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Reintentar" })).toHaveAttribute(
        "id",
        "profile-retry"
      );
      expect(screen.queryByRole("region", { name: "Email" })).not.toBeInTheDocument();
    });

    it("should load again with Reintentar and show Mi perfil when the connection is back (escenario 10)", async () => {
      await renderOffline();
      const pending = deferred<ApiResult<Profile>>();
      mockedAccounts.getProfile.mockReturnValueOnce(pending.promise);
      const user = userEvent.setup();

      await user.click(screen.getByRole("button", { name: "Reintentar" }));

      expect(within(getMain()).getByRole("status")).toHaveTextContent("Cargando…");
      pending.resolve(apiOk(PROFILE));
      expect(await screen.findByRole("region", { name: "Email" })).toBeInTheDocument();
      expect(mockedAccounts.getProfile).toHaveBeenCalledTimes(2);
    });

    it("should have no accessibility violations", async () => {
      const { container } = await renderOffline();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  it("should not focus the heading when it opens with a window on top", async () => {
    signedIn();
    mockedAccounts.getProfile.mockResolvedValue(apiOk(PROFILE));
    renderApp(["/profile/delete-account"]);
    await screen.findByRole("dialog", { name: "Eliminar tu cuenta" });
    await screen.findByRole("heading", { level: 2, name: "Email" });
    expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).not.toHaveFocus();
  });

  it("should call enterProfile only once with StrictMode", async () => {
    signedIn();
    mockedAccounts.getProfile.mockResolvedValue(apiOk(PROFILE));
    renderAppStrict(["/profile"]);

    await screen.findByRole("heading", { level: 2, name: "Email" });

    await waitFor(() => {
      expect(mockedAccounts.getProfile).toHaveBeenCalledTimes(1);
    });
  });
});
