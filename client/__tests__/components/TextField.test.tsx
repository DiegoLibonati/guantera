import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { Calendar } from "lucide-react";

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

    it("should render a text input with the email keyboard (research R14)", () => {
      renderComponent({ id: "email", label: "Email", inputMode: "email" });
      const input = screen.getByLabelText("Email");
      expect(input).toHaveAttribute("type", "text");
      expect(input).toHaveAttribute("inputmode", "email");
    });

    it("should show the hint and reference it in aria-describedby", () => {
      renderComponent({ id: "date", label: "Fecha", hint: "DD/MM/AAAA" });
      const hint = screen.getByText("DD/MM/AAAA");
      const input = screen.getByLabelText("Fecha");
      expect(input).toHaveAttribute("aria-describedby", hint.id);
      expect(input).toHaveAccessibleDescription("DD/MM/AAAA");
    });

    it("should put the label, then the input and then the hint line (RN6)", () => {
      renderComponent({ hint: "Ej.: AB 123 CD" });
      const label = screen.getByText("Patente");
      const input = screen.getByLabelText("Patente");
      const hint = screen.getByText("Ej.: AB 123 CD");
      expect(label.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(input.compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("should keep the hint line without a hint and point aria-describedby to it", () => {
      const { container } = renderComponent();
      const input = screen.getByLabelText("Patente");
      const line = container.querySelector("#plate-hint");
      expect(line).toBeInTheDocument();
      expect(line).toBeEmptyDOMElement();
      expect(input).toHaveAttribute("aria-describedby", "plate-hint");
      expect(input).not.toHaveAttribute("aria-invalid");
    });

    it("should replace the hint with the error and mark the input as invalid", () => {
      renderComponent({ hint: "Ej.: AB 123 CD", error: "La patente no es válida." });
      const input = screen.getByLabelText("Patente");
      expect(screen.getByText("La patente no es válida.")).toHaveAttribute("id", "plate-hint");
      expect(screen.queryByText("Ej.: AB 123 CD")).not.toBeInTheDocument();
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAttribute("aria-describedby", "plate-hint");
      expect(input).toHaveAccessibleDescription("La patente no es válida.");
    });

    it("should hide the prefix and the suffix from screen readers, outside the value", () => {
      renderComponent({ id: "cost", label: "Costo (opcional)", prefix: "$", value: "85.000" });
      expect(screen.getByText("$")).toHaveAttribute("aria-hidden", "true");
      expect(screen.getByLabelText("Costo (opcional)")).toHaveValue("85.000");
    });

    it("should draw the suffix after the input", () => {
      renderComponent({ id: "km", label: "Kilometraje", suffix: "km", value: "45.000" });
      const suffix = screen.getByText("km");
      const input = screen.getByLabelText("Kilometraje");
      expect(suffix).toHaveAttribute("aria-hidden", "true");
      expect(input).toHaveValue("45.000");
      expect(input.compareDocumentPosition(suffix) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it("should have no accessibility violations with prefix and suffix", async () => {
      const { container } = render(
        <>
          <TextField id="km" label="Kilometraje" suffix="km" value="" onChange={mockOnChange} />
          <TextField
            id="cost"
            label="Costo (opcional)"
            prefix="$"
            value=""
            onChange={mockOnChange}
          />
        </>
      );
      expect(await axe(container)).toHaveNoViolations();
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

  describe("icons (CA17, CA18, R8, R9)", () => {
    it("should draw the icon after the input, hidden and out of the tab order", async () => {
      const { container } = renderComponent({ icon: Calendar });
      const user = userEvent.setup();
      const icon = container.querySelector(".text-field__control svg");
      expect(icon).toHaveClass("icon", "icon--control", "text-field__icon", "lucide-calendar");
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon?.previousElementSibling).toBe(screen.getByRole("textbox", { name: "Patente" }));
      expect(container.querySelector(".text-field__control")).toHaveClass(
        "text-field__control--icon"
      );
      await user.tab();
      expect(screen.getByRole("textbox", { name: "Patente" })).toHaveFocus();
      await user.tab();
      expect(document.body).toHaveFocus();
    });

    it("should not draw any icon without icon nor error", () => {
      const { container } = renderComponent({ hint: "Como figura en la chapa." });
      expect(container.querySelector("svg")).toBeNull();
      expect(container.querySelector(".text-field__control")).not.toHaveClass(
        "text-field__control--icon"
      );
    });

    it("should draw the line with FieldHint and circle-alert of 16 px before the error", () => {
      const { container } = renderComponent({ error: "Ingresá la patente." });
      const line = container.querySelector("#plate-hint");
      expect(line).toHaveClass("field-hint", "field-hint--error");
      expect(line?.firstElementChild).toHaveClass("icon", "icon--error", "lucide-circle-alert");
      expect(screen.getByRole("textbox")).toHaveAttribute("aria-describedby", "plate-hint");
      expect(screen.getByRole("textbox")).toHaveAccessibleDescription("Ingresá la patente.");
    });

    it("should draw the line with FieldHint and no icon with the hint", () => {
      const { container } = renderComponent({ hint: "Como figura en la chapa." });
      const line = container.querySelector("#plate-hint");
      expect(line?.className).toBe("field-hint");
      expect(line?.querySelector("svg")).toBeNull();
    });

    it("should have no accessibility violations with the icon and an error", async () => {
      const { container } = renderComponent({ icon: Calendar, error: "Ingresá la patente." });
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
