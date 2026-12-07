import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useState } from "react";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { PasswordFieldProps } from "@/types/props";

import PasswordField from "@/components/PasswordField/PasswordField";

import { HOVER_QUERY } from "@/constants/vars";

import { setMediaQuery } from "@tests/__mocks__/matchMedia.mock";

const mockOnChange = jest.fn();

const Controlled = (props: Partial<PasswordFieldProps>): JSX.Element => {
  const [value, setValue] = useState("");
  return (
    <PasswordField
      id="password"
      label="Contraseña"
      value={value}
      autoComplete="current-password"
      onChange={(next) => {
        mockOnChange(next);
        setValue(next);
      }}
      {...props}
    />
  );
};

const renderComponent = (props: Partial<PasswordFieldProps> = {}): RenderResult =>
  render(<Controlled {...props} />);

describe("PasswordField", () => {
  it("should associate the label with a password input", () => {
    renderComponent();
    const input = screen.getByLabelText("Contraseña");
    expect(input.tagName).toBe("INPUT");
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveAttribute("autocapitalize", "none");
    expect(input).toHaveAttribute("autocorrect", "off");
    expect(input).toHaveAttribute("spellcheck", "false");
    expect(input).toHaveAttribute("autocomplete", "current-password");
  });

  it("should pass the autocomplete value", () => {
    renderComponent({ autoComplete: "new-password" });
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("autocomplete", "new-password");
  });

  it("should have the eye as an icon button named Mostrar contraseña that controls the input (CA10)", () => {
    renderComponent();
    const button = screen.getByRole("button", { name: "Mostrar contraseña" });
    expect(button).toHaveAttribute("id", "password-toggle");
    expect(button).toHaveAttribute("aria-controls", "password");
    expect(button).toHaveAttribute("type", "button");
    expect(button).not.toHaveAttribute("aria-pressed");
    expect(button).toHaveClass("action", "action--text", "icon-button", "password-field__toggle");
    expect(button.querySelector("svg.lucide-eye")).toHaveAttribute("aria-hidden", "true");
    expect(button).toHaveTextContent(/^$/);
  });

  it("should show and hide the password keeping the value and the focus on the button", async () => {
    renderComponent();
    const user = userEvent.setup();
    const input = screen.getByLabelText("Contraseña");
    await user.type(input, "auto1234");
    await user.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("auto1234");
    const hide = screen.getByRole("button", { name: "Ocultar contraseña" });
    expect(hide).toHaveFocus();
    expect(hide.querySelector("svg.lucide-eye-off")).toBeInTheDocument();
    await user.click(hide);
    expect(input).toHaveAttribute("type", "password");
    expect(input).toHaveValue("auto1234");
    expect(screen.getByRole("button", { name: "Mostrar contraseña" })).toHaveFocus();
  });

  it("should not show the words Mostrar nor Ocultar", async () => {
    renderComponent();
    const user = userEvent.setup();
    expect(screen.queryByText("Mostrar")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(screen.queryByText("Ocultar")).not.toBeInTheDocument();
  });

  describe("tooltip", () => {
    beforeEach(() => {
      jest.useFakeTimers();
      setMediaQuery(HOVER_QUERY, true);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should say Mostrar contraseña with the keyboard and Ocultar contraseña after Enter, without closing", async () => {
      renderComponent();
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
      await user.tab();
      await user.tab();
      expect(screen.getByRole("button", { name: "Mostrar contraseña" })).toHaveFocus();
      const tooltip = document.querySelector(".tooltip");
      expect(tooltip).toHaveTextContent(/^Mostrar contraseña$/);

      await user.keyboard("{Enter}");
      act(() => {
        jest.advanceTimersByTime(1000);
      });

      expect(document.querySelector(".tooltip")).toBe(tooltip);
      expect(tooltip).toHaveTextContent(/^Ocultar contraseña$/);
    });
  });

  it("should call onChange with pasted text without trimming it", async () => {
    renderComponent();
    const user = userEvent.setup();
    await user.click(screen.getByLabelText("Contraseña"));
    await user.paste("auto 1234");
    expect(mockOnChange).toHaveBeenLastCalledWith("auto 1234");
  });

  it("should describe the input with the hint line, below the input", () => {
    renderComponent({ hint: "Entre 8 y 64 caracteres." });
    const input = screen.getByLabelText("Contraseña");
    const hint = screen.getByText("Entre 8 y 64 caracteres.");
    expect(input).toHaveAttribute("aria-describedby", "password-hint");
    expect(input).toHaveAccessibleDescription("Entre 8 y 64 caracteres.");
    expect(input.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("should keep the hint line without a hint", () => {
    const { container } = renderComponent();
    expect(container.querySelector("#password-hint")).toBeEmptyDOMElement();
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute(
      "aria-describedby",
      "password-hint"
    );
  });

  it("should replace the hint with the error", () => {
    renderComponent({ hint: "Entre 8 y 64 caracteres.", error: "Ingresá tu contraseña." });
    const input = screen.getByLabelText("Contraseña");
    expect(input).toHaveAttribute("aria-describedby", "password-hint");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Ingresá tu contraseña.");
    expect(screen.queryByText("Entre 8 y 64 caracteres.")).not.toBeInTheDocument();
  });

  it("should draw the line with FieldHint, with circle-alert of 16 px only with the error (R9)", () => {
    const { container, rerender } = renderComponent({ hint: "Entre 8 y 64 caracteres." });
    const line = (): Element | null => container.querySelector("#password-hint");
    expect(line()?.className).toBe("field-hint");
    expect(line()?.querySelector("svg")).toBeNull();
    rerender(<Controlled hint="Entre 8 y 64 caracteres." error="Ingresá tu contraseña." />);
    expect(line()).toHaveClass("field-hint", "field-hint--error");
    expect(line()?.firstElementChild).toHaveClass("icon", "icon--error", "lucide-circle-alert");
  });

  it("should put the eye inside the field, as a text button (RN6)", () => {
    const { container } = renderComponent();
    const control = container.querySelector(".password-field__control");
    const button = screen.getByRole("button", { name: "Mostrar contraseña" });
    expect(control).toContainElement(screen.getByLabelText("Contraseña"));
    expect(control).toContainElement(button);
    expect(button).toHaveClass("action", "action--text");
  });

  it("should have no accessibility violations with an error", async () => {
    const { container } = renderComponent({ error: "Ingresá tu contraseña." });
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderComponent({ hint: "Entre 8 y 64 caracteres." });
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should have no accessibility violations with the password shown", async () => {
    const { container } = renderComponent();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Mostrar contraseña" }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
