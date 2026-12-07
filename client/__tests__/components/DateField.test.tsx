import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { useState } from "react";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";

import DateField from "@/components/DateField/DateField";

import { COARSE_POINTER_QUERY } from "@/constants/vars";

import { setMediaQuery } from "@tests/__mocks__/matchMedia.mock";

interface HarnessProps {
  initialValue?: string;
  error?: string;
}

const mockOnChange = jest.fn();

const Harness = ({ initialValue = "", error }: HarnessProps): JSX.Element => {
  const [value, setValue] = useState(initialValue);
  return (
    <DateField
      id="service-record-date"
      value={value}
      onChange={(next) => {
        mockOnChange(next);
        setValue(next);
      }}
      error={error}
    />
  );
};

const renderComponent = (props: HarnessProps = {}): RenderResult => render(<Harness {...props} />);

const getDateInput = (): HTMLInputElement => screen.getByLabelText<HTMLInputElement>("Fecha");

describe("DateField", () => {
  describe("with a mouse", () => {
    it("should be a text field with the hint DD/MM/AAAA", () => {
      renderComponent({ initialValue: "15/03/2026" });
      const input = getDateInput();
      expect(input).toHaveAttribute("type", "text");
      expect(input).toHaveValue("15/03/2026");
      expect(input).toHaveAccessibleDescription("DD/MM/AAAA");
    });

    it("should let the owner type the date", async () => {
      renderComponent();
      const user = userEvent.setup();
      await user.type(getDateInput(), "15/03/2026");
      expect(mockOnChange).toHaveBeenLastCalledWith("15/03/2026");
      expect(getDateInput()).toHaveValue("15/03/2026");
    });

    it("should replace the hint with the error", () => {
      renderComponent({ error: "Ingresá la fecha del service." });
      expect(getDateInput()).toHaveAccessibleDescription("Ingresá la fecha del service.");
      expect(getDateInput()).toHaveAttribute("aria-invalid", "true");
      expect(screen.queryByText("DD/MM/AAAA")).not.toBeInTheDocument();
    });

    it("should forward inputRef to the input", () => {
      const ref = { current: null as HTMLInputElement | null };
      render(<DateField id="date" value="" onChange={mockOnChange} inputRef={ref} />);
      expect(ref.current).toBe(screen.getByLabelText("Fecha"));
    });

    it("should be a TextField with calendar to the right (CA17)", () => {
      const { container } = renderComponent({ initialValue: "15/03/2026" });
      const icon = container.querySelector("svg.lucide-calendar");
      expect(icon).toHaveClass("icon", "icon--control", "text-field__icon");
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon?.previousElementSibling).toBe(getDateInput());
    });

    it("should draw the line with FieldHint", () => {
      const { container } = renderComponent({ error: "Ingresá la fecha del service." });
      const line = container.querySelector("#service-record-date-hint");
      expect(line).toHaveClass("field-hint", "field-hint--error");
      expect(line?.querySelector("svg.lucide-circle-alert")).toHaveClass("icon--error");
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderComponent({ initialValue: "15/03/2026" });
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("touching the screen", () => {
    beforeEach(() => {
      setMediaQuery(COARSE_POINTER_QUERY, true);
    });

    it("should show the date as DD/MM/AAAA over a date input labeled Fecha", () => {
      renderComponent({ initialValue: "15/03/2026" });
      const input = getDateInput();
      expect(input).toHaveAttribute("type", "date");
      expect(input).toHaveValue("2026-03-15");
      expect(screen.getByText("15/03/2026")).toBeInTheDocument();
    });

    it("should draw calendar inside the control, with the date input as the only focus (CA17, CL9)", async () => {
      const { container } = renderComponent({ initialValue: "15/03/2026" });
      const user = userEvent.setup();
      const control = container.querySelector(".date-field__control");
      const icon = control?.querySelector("svg.lucide-calendar");
      expect(icon).toHaveClass("icon", "icon--control", "date-field__icon");
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(control?.lastElementChild).toBe(getDateInput());
      await user.tab();
      expect(getDateInput()).toHaveFocus();
      await user.tab();
      expect(document.body).toHaveFocus();
    });

    it("should draw the line with FieldHint, with the icon only with an error", () => {
      const { container, rerender } = render(
        <DateField id="service-record-date" value="" onChange={mockOnChange} />
      );
      const line = (): Element | null => container.querySelector("#service-record-date-hint");
      expect(line()?.className).toBe("field-hint");
      expect(line()?.querySelector("svg")).toBeNull();
      rerender(
        <DateField
          id="service-record-date"
          value=""
          onChange={mockOnChange}
          error="Ingresá la fecha del service."
        />
      );
      expect(line()).toHaveClass("field-hint", "field-hint--error");
      expect(line()?.querySelector("svg.lucide-circle-alert")).toHaveClass("icon--error");
    });

    it("should not limit the dates of the calendar (CL19)", () => {
      renderComponent({ initialValue: "15/03/2026" });
      expect(getDateInput()).not.toHaveAttribute("min");
      expect(getDateInput()).not.toHaveAttribute("max");
    });

    it("should show nothing and leave the date input empty without a date", () => {
      const { container } = renderComponent();
      expect(getDateInput()).toHaveValue("");
      expect(container.querySelector(".date-field__display")).toBeEmptyDOMElement();
    });

    it("should turn the date chosen in the calendar into DD/MM/AAAA", () => {
      renderComponent();
      fireEvent.change(getDateInput(), { target: { value: "2026-03-15" } });
      expect(mockOnChange).toHaveBeenLastCalledWith("15/03/2026");
      expect(screen.getByText("15/03/2026")).toBeInTheDocument();
    });

    it("should leave the field empty when the date is cleared", () => {
      renderComponent({ initialValue: "15/03/2026" });
      fireEvent.change(getDateInput(), { target: { value: "" } });
      expect(mockOnChange).toHaveBeenLastCalledWith("");
      expect(getDateInput()).toHaveValue("");
    });

    it("should keep the hint DD/MM/AAAA in its line", () => {
      renderComponent();
      expect(getDateInput()).toHaveAccessibleDescription("DD/MM/AAAA");
    });

    it("should replace the hint with the error", () => {
      renderComponent({ error: "La fecha no puede ser posterior a hoy." });
      expect(getDateInput()).toHaveAccessibleDescription("La fecha no puede ser posterior a hoy.");
      expect(getDateInput()).toHaveAttribute("aria-invalid", "true");
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderComponent({ initialValue: "15/03/2026" });
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should have no accessibility violations with an error", async () => {
      const { container } = renderComponent({ error: "Ingresá la fecha del service." });
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  it("should change its form when the pointer changes", () => {
    renderComponent({ initialValue: "15/03/2026" });
    expect(getDateInput()).toHaveAttribute("type", "text");
    act(() => {
      setMediaQuery(COARSE_POINTER_QUERY, true);
    });
    expect(getDateInput()).toHaveAttribute("type", "date");
    expect(getDateInput()).toHaveValue("2026-03-15");
  });
});
