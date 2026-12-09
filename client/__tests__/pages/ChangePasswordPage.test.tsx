import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { ApiResult } from "@/types/api";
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

const PENDING: Profile = { email: "ana@mail.com", pendingEmail: "ana.perez@mail.com" };

const renderPage = async (
  entries: string[] = ["/profile", "/profile/password"],
  profile: Profile = PENDING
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
  await screen.findByRole("dialog", { name: "Cambiar contraseña" });
  await screen.findByRole("region", { name: "Email" });
  return result;
};

const getWindow = (): HTMLElement => screen.getByRole("dialog", { name: "Cambiar contraseña" });

const currentField = (): HTMLElement => within(getWindow()).getByLabelText("Contraseña actual");

const newField = (): HTMLElement => within(getWindow()).getByLabelText("Contraseña nueva");

const submitButton = (): HTMLElement =>
  within(getWindow()).getByRole("button", { name: /^Guardar$|^Guardando…$/ });

const fill = async (current: string, next: string): Promise<ReturnType<typeof userEvent.setup>> => {
  const user = userEvent.setup();
  if (current !== "") await user.type(currentField(), current);
  if (next !== "") await user.type(newField(), next);
  return user;
};

const submit = async (current: string, next: string): Promise<void> => {
  const user = await fill(current, next);
  await user.click(submitButton());
};

const expectClosedOnProfile = async (): Promise<void> => {
  await waitFor(() => {
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  expect(screen.getByTestId("address")).toHaveTextContent(/^\/profile$/);
  expect(screen.getByRole("link", { name: "Cambiar contraseña" })).toHaveFocus();
};

describe("ChangePasswordPage", () => {
  it("should be a window over Mi perfil with its two fields and buttons, and the focus on Contraseña actual", async () => {
    await renderPage();
    expect(
      within(getWindow()).getByRole("heading", { level: 2, name: "Cambiar contraseña" })
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeInTheDocument();
    expect(currentField()).toHaveAttribute("id", "change-password-current");
    expect(currentField()).toHaveAttribute("autocomplete", "current-password");
    expect(currentField()).toHaveFocus();
    expect(newField()).toHaveAttribute("id", "change-password-new");
    expect(newField()).toHaveAttribute("autocomplete", "new-password");
    expect(within(getWindow()).getByText("Entre 8 y 64 caracteres.")).toBeInTheDocument();
    expect(within(getWindow()).getAllByText("Entre 8 y 64 caracteres.")).toHaveLength(1);
    expect(submitButton()).toHaveAttribute("id", "change-password-submit");
    expect(submitButton()).toHaveClass("action--primary");
    const cancel = within(getWindow()).getByRole("button", { name: "Cancelar" });
    expect(cancel).toHaveAttribute("id", "change-password-cancel");
    expect(cancel).toHaveClass("action--secondary");
  });

  it("should not draw icons in the title, Guardar nor Cancelar (RN2)", async () => {
    await renderPage();
    expectNoIcon(
      within(getWindow()).getByRole("heading", { name: "Cambiar contraseña" }),
      submitButton(),
      within(getWindow()).getByRole("button", { name: "Cancelar" })
    );
  });

  describe("without sending anything", () => {
    it.each([
      ["", "", "Ingresá tu contraseña.", "Ingresá tu contraseña."],
      ["auto1234", "", null, "Ingresá tu contraseña."],
      ["auto1234", "moto567", null, "La contraseña tiene que tener al menos 8 caracteres."],
      ["auto1234", "a".repeat(65), null, "La contraseña puede tener hasta 64 caracteres."],
      ["auto1234", "auto1234", null, "La contraseña nueva tiene que ser distinta de la actual."],
    ])(
      "should show the errors of %p and %p next to each field (CA21, CA22, CL18)",
      async (current, next, currentError, newError) => {
        await renderPage();

        await submit(current, next);

        if (currentError) {
          expect(currentField()).toHaveAttribute("aria-invalid", "true");
          expect(currentField()).toHaveAccessibleDescription(currentError);
          expect(currentField()).toHaveFocus();
        } else {
          expect(currentField()).not.toHaveAttribute("aria-invalid", "true");
          expect(newField()).toHaveFocus();
        }
        expect(newField()).toHaveAttribute("aria-invalid", "true");
        expect(newField()).toHaveAccessibleDescription(newError);
        expect(mockedAccounts.changePassword).not.toHaveBeenCalled();
      }
    );

    it("should have no accessibility violations with field errors", async () => {
      const { container } = await renderPage();
      await submit("", "");
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("with 204", () => {
    it("should clear the pending email, show Contraseña actualizada., close and give the focus back (FR-012, CL5)", async () => {
      mockedAccounts.changePassword.mockResolvedValue(apiOk(null, 204));
      await renderPage();

      await submit("auto1234", "moto5678");

      expect(mockedAccounts.changePassword).toHaveBeenCalledWith("auto1234", "moto5678");
      await expectClosedOnProfile();
      expect(await screen.findByText("Contraseña actualizada.")).toBeInTheDocument();
      expect(
        within(screen.getByRole("region", { name: "Email" })).getByRole("status")
      ).toBeEmptyDOMElement();
    });
  });

  describe("with an error answer", () => {
    it("should show the field errors that came with 400 invalidFields", async () => {
      mockedAccounts.changePassword.mockResolvedValue(
        apiHttpError(400, {
          code: "invalidFields",
          fields: { password: "passwordRequired", newPassword: "passwordUnchanged" },
        })
      );
      await renderPage();

      await submit("auto1234", "moto5678");

      expect(await within(getWindow()).findByText("Ingresá tu contraseña.")).toBeInTheDocument();
      expect(
        within(getWindow()).getByText("La contraseña nueva tiene que ser distinta de la actual.")
      ).toBeInTheDocument();
      expect(currentField()).toHaveFocus();
    });

    it("should show wrongPassword in Contraseña actual with the focus there", async () => {
      mockedAccounts.changePassword.mockResolvedValue(apiHttpError(403, { code: "wrongPassword" }));
      await renderPage();

      await submit("mala1234", "moto5678");

      expect(
        await within(getWindow()).findByText("La contraseña es incorrecta.")
      ).toBeInTheDocument();
      expect(currentField()).toHaveAttribute("aria-invalid", "true");
      expect(currentField()).toHaveFocus();
    });

    it("should show tooManyAttempts next to the buttons (CA23, CL11)", async () => {
      mockedAccounts.changePassword.mockResolvedValue(
        apiHttpError(429, { code: "tooManyAttempts" })
      );
      const { container } = await renderPage();

      await submit("auto1234", "moto5678");

      const alert = await within(getWindow()).findByRole("alert");
      expect(alert).toHaveTextContent("Demasiados intentos. Probá de nuevo en 15 minutos.");
      expectAlertMessage(alert, "window__alert");
      expect(await axe(container)).toHaveNoViolations();
    });

    it.each([
      ["sessionClosed", "Tu sesión se cerró. Iniciá sesión de nuevo."],
      ["noSession", null],
    ] as const)("should end the session with 401 %s (CL20, CL28)", async (code, notice) => {
      mockedAccounts.changePassword.mockResolvedValue(apiHttpError(401, { code }));
      await renderPage();

      await submit("auto1234", "moto5678");

      expect(
        await screen.findByRole("heading", { level: 1, name: "Iniciá sesión" })
      ).toBeInTheDocument();
      if (notice) expect(screen.getByText(notice)).toBeInTheDocument();
      else expect(screen.queryByText(/Tu sesión se cerró/)).not.toBeInTheDocument();
    });

    it.each([
      ["without connection", apiNetworkError<null>()],
      ["with 503", apiHttpError<null>(503, { code: "unavailable" })],
    ])(
      "should show saveError next to the buttons %s and keep what was written (CL8)",
      async (_case, failure) => {
        mockedAccounts.changePassword.mockResolvedValue(failure);
        await renderPage();

        await submit("auto1234", "moto5678");

        expect(await within(getWindow()).findByRole("alert")).toHaveTextContent(
          "No se pudo guardar. Revisá tu conexión e intentá de nuevo."
        );
        expect(currentField()).toHaveValue("auto1234");
        expect(newField()).toHaveValue("moto5678");
      }
    );
  });

  it("should send one request with two taps, with Guardando… and Cancelar aria-disabled (RN7)", async () => {
    const pending = deferred<ApiResult<null>>();
    mockedAccounts.changePassword.mockReturnValue(pending.promise);
    await renderPage();
    const user = await fill("auto1234", "moto5678");

    await user.click(submitButton());
    await user.click(submitButton());

    expect(mockedAccounts.changePassword).toHaveBeenCalledTimes(1);
    expect(submitButton()).toHaveTextContent("Guardando…");
    expect(within(getWindow()).getByRole("button", { name: "Cancelar" })).toHaveAttribute(
      "aria-disabled",
      "true"
    );
    const close = within(getWindow()).getByRole("button", { name: "Cerrar" });
    expect(close).toHaveAttribute("aria-disabled", "true");
    await user.click(close);
    expect(getWindow()).toBeInTheDocument();
    expect(screen.getByTestId("address")).toHaveTextContent(/^\/profile\/password$/);
    await act(async () => {
      pending.resolve(apiNetworkError());
      await pending.promise;
    });
  });

  it("should close with the X, back to /profile with the focus on Cambiar contraseña (CA13)", async () => {
    await renderPage();
    const user = userEvent.setup();
    await user.click(within(getWindow()).getByRole("button", { name: "Cerrar" }));
    await expectClosedOnProfile();
  });

  it.each([
    ["coming from Mi perfil", ["/profile", "/profile/password"]],
    ["opened directly", ["/profile/password"]],
  ])("should close with Cancelar %s, back to /profile", async (_case, entries) => {
    await renderPage(entries);
    const user = userEvent.setup();
    await user.click(within(getWindow()).getByRole("button", { name: "Cancelar" }));
    await expectClosedOnProfile();
    expect(mockedAccounts.changePassword).not.toHaveBeenCalled();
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
