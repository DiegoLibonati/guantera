import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";

import AccountMenu from "@/components/AccountMenu/AccountMenu";

import VehicleService from "@/services/vehicleService";

import { renderWithProvider } from "@tests/__mocks__/render.mock";
import { apiOk, createMockMe } from "@tests/__mocks__/vehicle.mock";

jest.mock("@/services/vehicleService");

const mockedService = jest.mocked(VehicleService);

const mockLogout = jest.fn();

const renderMenu = (email = "ana@mail.com", address = "/vehiculos/42"): RenderResult => {
  mockedService.getMe.mockResolvedValue(apiOk(createMockMe()));
  return renderWithProvider(
    <>
      <AccountMenu email={email} onLogout={mockLogout} />
      <p>Lugar vacío</p>
    </>,
    [address]
  );
};

const menuButton = (): HTMLElement => screen.getByRole("button", { name: "Menú de la cuenta" });

const panel = (container: HTMLElement): Element => {
  const element = container.querySelector(".account-menu__panel");
  if (!element) throw new Error("sin panel");
  return element;
};

const profileItem = (): HTMLElement => screen.getByRole("menuitem", { name: "Mi perfil" });

const logoutItem = (): HTMLElement => screen.getByRole("menuitem", { name: "Cerrar sesión" });

const openWithClick = async (): Promise<ReturnType<typeof userEvent.setup>> => {
  const user = userEvent.setup();
  await user.click(menuButton());
  await waitFor(() => {
    expect(profileItem()).toHaveFocus();
  });
  return user;
};

const expectClosed = (container: HTMLElement): void => {
  expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  expect(panel(container)).toHaveAttribute("hidden");
  expect(panel(container)).toHaveAttribute("inert");
};

describe("AccountMenu", () => {
  describe("closed", () => {
    it("should be a menu button with its name, the popup type and the list it controls (CA1, CA6)", () => {
      const { container } = renderMenu();
      const button = menuButton();
      expect(button).toHaveAttribute("id", "account-menu-button");
      expect(button).toHaveAttribute("aria-haspopup", "menu");
      expect(button).toHaveAttribute("aria-controls", "account-menu-list");
      expectClosed(container);
    });

    it("should hide the picture and the arrow from screen readers", () => {
      renderMenu();
      const drawings = menuButton().querySelectorAll("svg");
      expect(drawings).toHaveLength(2);
      drawings.forEach((drawing) => {
        expect(drawing).toHaveAttribute("aria-hidden", "true");
      });
      expect(menuButton().querySelector(".avatar--header")).not.toBeNull();
    });

    it("should not show the menu nor its options", () => {
      renderMenu();
      expect(screen.queryByRole("menu")).not.toBeInTheDocument();
      expect(screen.queryByRole("menuitem")).not.toBeInTheDocument();
      expect(screen.getByText("ana@mail.com")).not.toBeVisible();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderMenu();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("open with a click", () => {
    it("should expand and show the email, the menu and its two options (CA2, RN3)", async () => {
      const { container } = renderMenu();

      await openWithClick();

      expect(menuButton()).toHaveAttribute("aria-expanded", "true");
      expect(panel(container)).not.toHaveAttribute("hidden");
      expect(panel(container)).not.toHaveAttribute("inert");
      const email = screen.getByText("ana@mail.com");
      expect(email).toHaveAttribute("id", "account-menu-email");
      expect(email).toBeVisible();
      const menu = screen.getByRole("menu", { name: "ana@mail.com" });
      expect(menu).toHaveAttribute("id", "account-menu-list");
      expect(menu).toHaveAttribute("aria-labelledby", "account-menu-email");
      expect(profileItem().tagName).toBe("A");
      expect(profileItem()).toHaveAttribute("href", "/perfil");
      expect(logoutItem().tagName).toBe("BUTTON");
      expect(profileItem()).toHaveAttribute("tabindex", "-1");
      expect(logoutItem()).toHaveAttribute("tabindex", "-1");
    });

    it("should put the focus on Mi perfil", async () => {
      renderMenu();
      await openWithClick();
      expect(profileItem()).toHaveFocus();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderMenu();
      await openWithClick();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("keyboard (CA5)", () => {
    it.each(["{Enter}", " "])(
      "should open with %p on the button and focus Mi perfil",
      async (key) => {
        renderMenu();
        const user = userEvent.setup();
        menuButton().focus();

        await user.keyboard(key);

        await waitFor(() => {
          expect(profileItem()).toHaveFocus();
        });
        expect(menuButton()).toHaveAttribute("aria-expanded", "true");
      }
    );

    it("should move with the down arrow and come back from the last option", async () => {
      renderMenu();
      const user = await openWithClick();

      await user.keyboard("{ArrowDown}");
      expect(logoutItem()).toHaveFocus();

      await user.keyboard("{ArrowDown}");
      expect(profileItem()).toHaveFocus();
    });

    it("should go from Mi perfil to Cerrar sesión with the up arrow", async () => {
      renderMenu();
      const user = await openWithClick();

      await user.keyboard("{ArrowUp}");

      expect(logoutItem()).toHaveFocus();
    });

    it("should put the focus on the button after Enter on Cerrar sesión (CL27)", async () => {
      const { container } = renderMenu();
      const user = await openWithClick();

      await user.keyboard("{ArrowDown}");
      await user.keyboard("{Enter}");

      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalledTimes(1);
      });
      expectClosed(container);
      expect(menuButton()).toHaveFocus();
    });

    it("should close with Escape and put the focus on the button", async () => {
      const { container } = renderMenu();
      const user = await openWithClick();

      await user.keyboard("{Escape}");

      expectClosed(container);
      expect(menuButton()).toHaveFocus();
    });

    it.each([false, true])(
      "should close with Tab (shift %p), focus the button and let the key go on",
      async (shiftKey) => {
        const { container } = renderMenu();
        await openWithClick();

        let notCancelled = false;
        act(() => {
          notCancelled = fireEvent.keyDown(profileItem(), { key: "Tab", shiftKey });
        });

        expect(notCancelled).toBe(true);
        expectClosed(container);
        expect(menuButton()).toHaveFocus();
      }
    );
  });

  describe("with the mouse or a touch (CA3)", () => {
    it("should close with another click on the button and keep the focus there", async () => {
      const { container } = renderMenu();
      const user = await openWithClick();

      await user.click(menuButton());

      expectClosed(container);
      expect(menuButton()).toHaveFocus();
    });

    it("should not open when the mouse goes over the button", async () => {
      const { container } = renderMenu();
      const user = userEvent.setup();

      await user.hover(menuButton());

      expectClosed(container);
    });

    it("should close with Cerrar sesión and call onLogout once (FR-003)", async () => {
      const { container } = renderMenu();
      const user = await openWithClick();

      await user.click(logoutItem());

      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalledTimes(1);
      });
      expectClosed(container);
    });

    it("should put the focus back on the button after Cerrar sesión, so it is not lost when the session stays (CL27)", async () => {
      const { container } = renderMenu();
      const user = await openWithClick();

      await user.click(logoutItem());

      await waitFor(() => {
        expect(mockLogout).toHaveBeenCalledTimes(1);
      });
      expectClosed(container);
      expect(menuButton()).toHaveFocus();
    });

    it("should put the focus back on the button after Mi perfil in Mi perfil (CL25)", async () => {
      const { container } = renderMenu("ana@mail.com", "/perfil");
      const user = await openWithClick();

      await user.click(profileItem());

      await waitFor(() => {
        expectClosed(container);
      });
      expect(menuButton()).toHaveFocus();
    });

    it("should close with a touch on an empty place and do nothing else", async () => {
      const { container } = renderMenu();
      const user = await openWithClick();

      await user.click(screen.getByText("Lugar vacío"));

      await waitFor(() => {
        expectClosed(container);
      });
      expect(mockLogout).not.toHaveBeenCalled();
    });

    it("should not stop a click outside while it is closed", () => {
      renderMenu();

      expect(fireEvent.click(screen.getByText("Lugar vacío"))).toBe(true);
    });
  });

  it("should keep a 60 character email whole, and name the menu with it (CA8)", async () => {
    const email = `${"a".repeat(51)}@mail.com`;
    expect(email).toHaveLength(60);
    renderMenu(email);

    await openWithClick();

    expect(screen.getByText(email)).toHaveTextContent(email);
    expect(screen.getByRole("menu", { name: email })).toBeInTheDocument();
  });
});
