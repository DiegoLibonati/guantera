import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useState } from "react";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { PasswordFieldProps } from "@/types/props";

import PasswordField from "@/components/PasswordField/PasswordField";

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

  it("should have a Mostrar button that controls the input without aria-pressed", () => {
    renderComponent();
    const button = screen.getByRole("button", { name: "Mostrar" });
    expect(button).toHaveAttribute("aria-controls", "password");
    expect(button).toHaveAttribute("type", "button");
    expect(button).not.toHaveAttribute("aria-pressed");
  });

  it("should show and hide the password keeping the value and the focus on the button", async () => {
    renderComponent();
    const user = userEvent.setup();
    const input = screen.getByLabelText("Contraseña");
    await user.type(input, "auto1234");
    await user.click(screen.getByRole("button", { name: "Mostrar" }));
    expect(input).toHaveAttribute("type", "text");
    expect(input).toHaveValue("auto1234");
    const hide = screen.getByRole("button", { name: "Ocultar" });
    expect(hide).toHaveFocus();
    await user.click(hide);
    expect(input).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Mostrar" })).toHaveFocus();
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

  it("should put Mostrar inside the field, as a text button (RN6)", () => {
    const { container } = renderComponent();
    const control = container.querySelector(".password-field__control");
    const button = screen.getByRole("button", { name: "Mostrar" });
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
});
