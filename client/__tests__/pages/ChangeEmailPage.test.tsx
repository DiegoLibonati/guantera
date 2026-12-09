import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult, PendingEmailResponse } from "@/types/api";
import type { Profile } from "@/types/app";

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

const NO_CHANGE: Profile = { email: "ana@mail.com", pendingEmail: null };

const renderPage = async (
  entries: string[] = ["/profile", "/profile/email"],
  profile: Profile = NO_CHANGE
): Promise<RenderResult> => {
  mockedVehicles.getMe.mockResolvedValue(apiOk(createMockMe()));
  mockedAccounts.getProfile.mockResolvedValue(apiOk(profile));
  const result = renderWithProvider(
    <>
      <GuanteraRouter />
      <AddressProbe />
    </>,
    entries
  );
  await screen.findByRole("dialog", { name: "Cambiar email" });
  await screen.findByRole("region", { name: "Email" });
  return result;
};

const getWindow = (): HTMLElement => screen.getByRole("dialog", { name: "Cambiar email" });

const emailField = (): HTMLElement => within(getWindow()).getByLabelText("Email nuevo");

const passwordField = (): HTMLElement => within(getWindow()).getByLabelText("Contraseña actual");

const submitButton = (): HTMLElement =>
  within(getWindow()).getByRole("button", { name: /^Enviar enlace$|^Enviando…$/ });

const pendingNotice = (): HTMLElement =>
  within(screen.getByRole("region", { name: "Email" })).getByRole("status");

const fill = async (
  email: string,
  password: string
): Promise<ReturnType<typeof userEvent.setup>> => {
  const user = userEvent.setup();
  if (email !== "") await user.type(emailField(), email);
  if (password !== "") await user.type(passwordField(), password);
  return user;
};

const submit = async (email: string, password: string): Promise<void> => {
  const user = await fill(email, password);
  await user.click(submitButton());
};

const expectClosedOnProfile = async (): Promise<void> => {
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  expect(screen.getByTestId("address")).toHaveTextContent(/^\/profile$/);
  expect(screen.getByRole("link", { name: "Cambiar email" })).toHaveFocus();
};

describe("ChangeEmailPage", () => {
  it("should be a window over Mi perfil with its two fields and buttons, and the focus on Email nuevo", async () => {
    await renderPage();
    expect(
      within(getWindow()).getByRole("heading", { level: 2, name: "Cambiar email" })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
    const email = emailField();
    expect(email).toHaveAttribute("id", "change-email-email");
    expect(email).toHaveAttribute("type", "text");
    expect(email).toHaveAttribute("inputmode", "email");
    expect(email).toHaveAttribute("autocomplete", "email");
    expect(email).toHaveAttribute("autocapitalize", "none");
    expect(email).toHaveAttribute("autocorrect", "off");
    expect(email).toHaveAttribute("spellcheck", "false");
    expect(email).not.toHaveAccessibleDescription();
    expect(email).toHaveFocus();
    expect(passwordField()).toHaveAttribute("id", "change-email-password");
    expect(passwordField()).toHaveAttribute("autocomplete", "current-password");
    expect(passwordField()).not.toHaveAccessibleDescription();
    expect(submitButton()).toHaveAttribute("id", "change-email-submit");
    expect(submitButton()).toHaveClass("action--primary");
    const cancel = within(getWindow()).getByRole("button", { name: "Cancelar" });
    expect(cancel).toHaveAttribute("id", "change-email-cancel");
    expect(cancel).toHaveClass("action--secondary");
  });

  it("should not draw icons in the title, Enviar enlace nor Cancelar (RN2)", async () => {
    await renderPage();
    expectNoIcon(
      within(getWindow()).getByRole("heading", { name: "Cambiar email" }),
      submitButton(),
      within(getWindow()).getByRole("button", { name: "Cancelar" })
    );
  });

  describe("without sending anything", () => {
    it.each([
      ["", "", "Ingresá tu email.", "Ingresá tu contraseña."],
      ["ana@", "auto1234", "El email no es válido.", null],
      [" ANA@mail.com ", "auto1234", "Ese ya es tu email.", null],
      ["ana.perez@mail.com", "", null, "Ingresá tu contraseña."],
    ])(
      "should show the errors of %p and %p next to each field (RN4, CL1)",
      async (email, password, emailError, passwordError) => {
        await renderPage();

        await submit(email, password);

        if (emailError) {
          expect(emailField()).toHaveAttribute("aria-invalid", "true");
          expect(emailField()).toHaveAccessibleDescription(emailError);
          expect(emailField()).toHaveFocus();
        } else {
          expect(emailField()).not.toHaveAttribute("aria-invalid", "true");
          expect(passwordField()).toHaveFocus();
        }
        if (passwordError) {
          expect(passwordField()).toHaveAttribute("aria-invalid", "true");
          expect(passwordField()).toHaveAccessibleDescription(passwordError);
        } else {
          expect(passwordField()).not.toHaveAttribute("aria-invalid", "true");
        }
        expect(mockedAccounts.requestEmailChange).not.toHaveBeenCalled();
      }
    );

    it("should have no accessibility violations with field errors", async () => {
      const { container } = await renderPage();
      await submit("", "");
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("with 202", () => {
    it("should close, give the focus back and show the notice in the Email card (CA14)", async () => {
      mockedAccounts.requestEmailChange.mockResolvedValue(
        apiOk({ pendingEmail: "ana.perez@mail.com" }, 202)
      );
      await renderPage();

      await submit("Ana.Perez@mail.com", "auto1234");

      expect(mockedAccounts.requestEmailChange).toHaveBeenCalledWith(
        "ana.perez@mail.com",
        "auto1234"
      );
      await expectClosedOnProfile();
      expect(pendingNotice()).toHaveTextContent(
        "Te enviamos un enlace a ana.perez@mail.com para confirmar el cambio."
      );
      expect(mockedAccounts.getProfile).toHaveBeenCalledTimes(1);
    });
  });

  describe("with an error answer", () => {
    it("should show the field errors that came with 400 invalidFields", async () => {
      mockedAccounts.requestEmailChange.mockResolvedValue(
        apiHttpError(400, {
          code: "invalidFields",
          fields: { email: "emailUnchanged", password: "passwordRequired" },
        })
      );
      await renderPage();

      await submit("ana.perez@mail.com", "auto1234");

      await waitFor(() => {
        expect(emailField()).toHaveAccessibleDescription("Ese ya es tu email.");
      });
      expect(passwordField()).toHaveAccessibleDescription("Ingresá tu contraseña.");
      expect(emailField()).toHaveFocus();
    });

    it("should show wrongPassword in Contraseña actual with the focus there (CA17)", async () => {
      mockedAccounts.requestEmailChange.mockResolvedValue(
        apiHttpError(403, { code: "wrongPassword" })
      );
      await renderPage();

      await submit("ana.perez@mail.com", "mala1234");

      await waitFor(() => {
        expect(passwordField()).toHaveAccessibleDescription("La contraseña es incorrecta.");
      });
      expect(passwordField()).toHaveAttribute("aria-invalid", "true");
      expect(passwordField()).toHaveFocus();
      expect(emailField()).not.toHaveAttribute("aria-invalid", "true");
    });

    it("should show emailTaken in Email nuevo with the focus there (CA16)", async () => {
      mockedAccounts.requestEmailChange.mockResolvedValue(
        apiHttpError(409, { code: "emailTaken" })
      );
      await renderPage();

      await submit("beto@mail.com", "auto1234");

      await waitFor(() => {
        expect(emailField()).toHaveAccessibleDescription("Ya existe una cuenta con ese email.");
      });
      expect(emailField()).toHaveFocus();
    });

    it.each([
      ["tooManyAttempts", "Demasiados intentos. Probá de nuevo en 15 minutos."],
      ["emailRateLimited", "Esperá unos minutos para pedir otro enlace."],
    ] as const)("should show %s next to the buttons (CL11, CL17)", async (code, text) => {
      mockedAccounts.requestEmailChange.mockResolvedValue(apiHttpError(429, { code }));
      const { container } = await renderPage();

      await submit("ana.perez@mail.com", "auto1234");

      const alert = await within(getWindow()).findByRole("alert");
      expect(alert).toHaveTextContent(text);
      expectAlertMessage(alert, "window__alert");
      expect(await axe(container)).toHaveNoViolations();
    });

    it.each([
      ["sessionClosed", "Tu sesión se cerró. Iniciá sesión de nuevo."],
      ["noSession", null],
    ] as const)("should end the session with 401 %s (CL20)", async (code, notice) => {
      mockedAccounts.requestEmailChange.mockResolvedValue(apiHttpError(401, { code }));
      await renderPage();

      await submit("ana.perez@mail.com", "auto1234");

      expect(
        await screen.findByRole("heading", { level: 1, name: "Iniciá sesión" })
      ).toBeInTheDocument();
      if (notice) expect(screen.getByText(notice)).toBeInTheDocument();
      else expect(screen.queryByText(/Tu sesión se cerró/)).not.toBeInTheDocument();
    });
  });

  describe("email that could not be sent", () => {
    const OLD_CHANGE: Profile = { email: "ana@mail.com", pendingEmail: "viejo@mail.com" };

    const failSending = async (): Promise<void> => {
      mockedAccounts.requestEmailChange.mockResolvedValue(
        apiHttpError<PendingEmailResponse>(503, { code: "emailUnavailable" })
      );
      await renderPage(undefined, OLD_CHANGE);
    };

    it("should show saveError, keep what was written and ask for Mi perfil once more with 5xx (CL30)", async () => {
      await failSending();
      mockedAccounts.getProfile.mockResolvedValue(apiOk(OLD_CHANGE));

      await submit("ana.perez@mail.com", "auto1234");

      expect(await within(getWindow()).findByRole("alert")).toHaveTextContent(
        "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
      );
      expect(emailField()).toHaveValue("ana.perez@mail.com");
      expect(passwordField()).toHaveValue("auto1234");
      await waitFor(() => {
        expect(mockedAccounts.getProfile).toHaveBeenCalledTimes(2);
      });
    });

    it("should leave the notice empty and the window open with what was written when Mi perfil answers without a pending change (CL30)", async () => {
      await failSending();
      mockedAccounts.getProfile.mockResolvedValue(apiOk(NO_CHANGE));

      await submit("ana.perez@mail.com", "auto1234");

      await waitFor(() => {
        expect(pendingNotice()).toBeEmptyDOMElement();
      });
      expect(getWindow()).toBeInTheDocument();
      expect(emailField()).toHaveValue("ana.perez@mail.com");
      expect(passwordField()).toHaveValue("auto1234");
      expect(within(getWindow()).getByRole("alert")).toHaveTextContent(
        "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
      );
    });

    it("should keep the notice as it was without connection (CL8, R13)", async () => {
      mockedAccounts.requestEmailChange.mockResolvedValue(apiNetworkError());
      await renderPage(undefined, OLD_CHANGE);
      mockedAccounts.getProfile.mockResolvedValue(apiNetworkError());

      await submit("ana.perez@mail.com", "auto1234");

      expect(await within(getWindow()).findByRole("alert")).toHaveTextContent(
        "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
      );
      expect(emailField()).toHaveValue("ana.perez@mail.com");
      await waitFor(() => {
        expect(mockedAccounts.getProfile).toHaveBeenCalledTimes(2);
      });
      expect(pendingNotice()).toHaveTextContent(
        "Te enviamos un enlace a viejo@mail.com para confirmar el cambio."
      );
    });

    it("should go to Iniciá sesión with Tu sesión se cerró… when Mi perfil answers 401 sessionClosed (CL20)", async () => {
      await failSending();
      mockedAccounts.getProfile.mockResolvedValue(apiHttpError(401, { code: "sessionClosed" }));

      await submit("ana.perez@mail.com", "auto1234");

      expect(
        await screen.findByRole("heading", { level: 1, name: "Iniciá sesión" })
      ).toBeInTheDocument();
      expect(screen.getByText("Tu sesión se cerró. Iniciá sesión de nuevo.")).toBeInTheDocument();
    });
  });

  it("should send one request with two taps, with Enviando… and Cancelar aria-disabled (RN7)", async () => {
    const pending = deferred<ApiResult<PendingEmailResponse>>();
    mockedAccounts.requestEmailChange.mockReturnValue(pending.promise);
    await renderPage();
    const user = await fill("ana.perez@mail.com", "auto1234");

    await user.click(submitButton());
    await user.click(submitButton());

    expect(mockedAccounts.requestEmailChange).toHaveBeenCalledTimes(1);
    expect(submitButton()).toHaveTextContent("Enviando…");
    expect(within(getWindow()).getByRole("button", { name: "Cancelar" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    const close = within(getWindow()).getByRole("button", { name: "Cerrar" });
    expect(close).toHaveAttribute("aria-disabled", "true");
    await user.click(close);
    expect(getWindow()).toBeInTheDocument();
    expect(screen.getByTestId("address")).toHaveTextContent(/^\/profile\/email$/);
    await act(async () => {
      pending.resolve(apiNetworkError());
      await pending.promise;
    });
  });

  it("should close with the X, back to /profile with the focus on Cambiar email (CA13)", async () => {
    await renderPage();
    const user = userEvent.setup();
    await user.click(within(getWindow()).getByRole("button", { name: "Cerrar" }));
    await expectClosedOnProfile();
  });

  it.each([
    ["coming from Mi perfil", ["/profile", "/profile/email"]],
    ["opened directly", ["/profile/email"]],
  ])("should close with Cancelar %s, back to /profile", async (_case, entries) => {
    await renderPage(entries);
    const user = userEvent.setup();
    await user.click(within(getWindow()).getByRole("button", { name: "Cancelar" }));
    await expectClosedOnProfile();
    expect(mockedAccounts.requestEmailChange).not.toHaveBeenCalled();
  });

  it("should close with Escape, back to /profile", async () => {
    await renderPage();
    fireEvent(getWindow(), new Event("cancel", { cancelable: true }));
    await expectClosedOnProfile();
  });

  it("should have no accessibility violations", async () => {
    const { container } = await renderPage();
    expect(await axe(container)).toHaveNoViolations();
  });
});
