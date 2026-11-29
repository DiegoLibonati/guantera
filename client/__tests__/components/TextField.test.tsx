import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { TextFieldProps } from "@/types/props";

import TextField from "@/components/TextField/TextField";

const mockOnChange = jest.fn();

const renderComponent = (props: Partial<TextFieldProps> = {}): RenderResult => {
  const defaultProps: TextFieldProps = {
    id: "plate",
    label: "Patente",
    value: "",
    onChange: mockOnChange,
    ...props,
  };
  return render(<TextField {...defaultProps} />);
};

describe("TextField", () => {
  describe("rendering", () => {
    it("should associate the label with a text input", () => {
      renderComponent();
      const input = screen.getByLabelText("Patente");
      expect(input.tagName).toBe("INPUT");
      expect(input).toHaveAttribute("type", "text");
    });

    it("should render an email input with type email", () => {
      renderComponent({ id: "email", label: "Email", type: "email" });
      expect(screen.getByLabelText("Email")).toHaveAttribute("type", "email");
    });

    it("should show the hint and reference it in aria-describedby", () => {
      renderComponent({ id: "date", label: "Fecha", hint: "DD/MM/AAAA" });
      const hint = screen.getByText("DD/MM/AAAA");
      const input = screen.getByLabelText("Fecha");
      expect(input).toHaveAttribute("aria-describedby", hint.id);
      expect(input).toHaveAccessibleDescription("DD/MM/AAAA");
    });

    it("should show the error, mark the input as invalid and describe it", () => {
      renderComponent({ hint: "Ayuda", error: "La patente no es válida." });
      const input = screen.getByLabelText("Patente");
      expect(screen.getByText("La patente no es válida.")).toBeInTheDocument();
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAttribute("aria-describedby", "plate-hint plate-error");
    });

    it("should not have aria-invalid nor aria-describedby without error or hint", () => {
      renderComponent();
      const input = screen.getByLabelText("Patente");
      expect(input).not.toHaveAttribute("aria-invalid");
      expect(input).not.toHaveAttribute("aria-describedby");
    });

    it("should pass the input attributes", () => {
      renderComponent({
        inputMode: "numeric",
        autoCapitalize: "characters",
        autoCorrect: "off",
        spellCheck: false,
        autoComplete: "off",
      });
      const input = screen.getByLabelText("Patente");
      expect(input).toHaveAttribute("inputmode", "numeric");
      expect(input).toHaveAttribute("autocapitalize", "characters");
      expect(input).toHaveAttribute("autocorrect", "off");
      expect(input).toHaveAttribute("spellcheck", "false");
      expect(input).toHaveAttribute("autocomplete", "off");
    });

    it("should show the value", () => {
      renderComponent({ value: "AB 123 CD" });
      expect(screen.getByLabelText("Patente")).toHaveValue("AB 123 CD");
    });

    it("should have no accessibility violations without error", async () => {
      const { container } = renderComponent({ hint: "Ayuda" });
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should have no accessibility violations with error", async () => {
      const { container } = renderComponent({ error: "La patente no es válida." });
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("behavior", () => {
    it("should call onChange with the value", async () => {
      renderComponent();
      const user = userEvent.setup();
      await user.type(screen.getByLabelText("Patente"), "a");
      expect(mockOnChange).toHaveBeenCalledWith("a");
    });

    it("should forward inputRef to the input", () => {
      const ref = { current: null as HTMLInputElement | null };
      renderComponent({ inputRef: ref });
      expect(ref.current).toBe(screen.getByLabelText("Patente"));
    });
  });
});
