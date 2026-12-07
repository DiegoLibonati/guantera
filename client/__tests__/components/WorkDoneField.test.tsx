import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";

import WorkDoneField from "@/components/WorkDoneField/WorkDoneField";

interface HarnessProps {
  initialValue?: string;
  error?: string;
}

const Harness = ({ initialValue = "", error }: HarnessProps): JSX.Element => {
  const [value, setValue] = useState(initialValue);
  return <WorkDoneField id="work-done" value={value} onChange={setValue} error={error} />;
};

const renderComponent = (props: HarnessProps = {}): RenderResult => {
  return render(<Harness {...props} />);
};

const lines = (count: number): string => Array.from({ length: count }, () => "a").join("\n");

const atBothLimits = `${"x".repeat(462)}\n${lines(19)}`;

const getTextarea = (): HTMLTextAreaElement =>
  screen.getByLabelText<HTMLTextAreaElement>("Qué se hizo");

describe("WorkDoneField", () => {
  describe("rendering", () => {
    it("should label the textarea", () => {
      renderComponent();
      expect(getTextarea().tagName).toBe("TEXTAREA");
    });

    it("should announce limits in a polite live region", () => {
      const { container } = renderComponent({ initialValue: "x".repeat(500) });
      const live = container.querySelector('[aria-live="polite"]');
      expect(live).toHaveTextContent("Máximo 500 caracteres.");
    });

    it("should not show limit messages below the limits", () => {
      renderComponent({ initialValue: "hola" });
      expect(screen.queryByText("Máximo 500 caracteres.")).not.toBeInTheDocument();
      expect(screen.queryByText("Máximo 20 renglones.")).not.toBeInTheDocument();
    });

    it("should show the hint Hasta 500 caracteres. below the textarea", () => {
      renderComponent();
      const hint = screen.getByText("Hasta 500 caracteres.");
      expect(getTextarea()).toHaveAttribute("aria-describedby", "work-done-hint");
      expect(getTextarea()).toHaveAccessibleDescription("Hasta 500 caracteres.");
      expect(
        getTextarea().compareDocumentPosition(hint) & Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
    });

    it("should replace the hint with the error and mark the textarea as invalid (CA18)", () => {
      renderComponent({ error: "Ingresá qué se hizo." });
      const textarea = getTextarea();
      expect(screen.getByText("Ingresá qué se hizo.")).toHaveAttribute("id", "work-done-hint");
      expect(screen.queryByText("Hasta 500 caracteres.")).not.toBeInTheDocument();
      expect(textarea).toHaveAttribute("aria-invalid", "true");
      expect(textarea).toHaveAttribute("aria-describedby", "work-done-hint");
      expect(textarea).toHaveAccessibleDescription("Ingresá qué se hizo.");
    });

    it("should not be invalid without error", () => {
      renderComponent();
      expect(getTextarea()).not.toHaveAttribute("aria-invalid");
    });

    it.each([
      ["the error over both limits", atBothLimits, "Ingresá qué se hizo.", "Ingresá qué se hizo."],
      [
        "Máximo 500 caracteres. over Máximo 20 renglones.",
        atBothLimits,
        undefined,
        "Máximo 500 caracteres.",
      ],
      ["Máximo 20 renglones. over the hint", lines(20), undefined, "Máximo 20 renglones."],
      ["the hint below the limits", "hola", undefined, "Hasta 500 caracteres."],
    ])("should show %s in the only line", (_name, initialValue, error, expected) => {
      const { container } = render(
        <WorkDoneField id="work-done" value={initialValue} onChange={jest.fn()} error={error} />
      );
      expect(container.querySelector("#work-done-hint")?.textContent).toBe(expected);
      expect(container.querySelectorAll("p")).toHaveLength(1);
    });

    it("should start with 3 rows and without the resize handle", () => {
      renderComponent();
      expect(getTextarea()).toHaveAttribute("rows", "3");
    });

    it("should set its height from scrollHeight while typing", async () => {
      const scrollHeight = jest.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(72);
      renderComponent();
      scrollHeight.mockReturnValue(168);
      const user = userEvent.setup();
      await user.type(getTextarea(), "a{Enter}b{Enter}c{Enter}d");
      expect(getTextarea().style.height).toBe("168px");
    });

    it("should set its height from scrollHeight with the initial value", () => {
      jest.spyOn(Element.prototype, "scrollHeight", "get").mockReturnValue(120);
      renderComponent({ initialValue: lines(5) });
      expect(getTextarea().style.height).toBe("120px");
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderComponent();
      expect(await axe(container)).toHaveNoViolations();
    });

    it("should have no accessibility violations with an error", async () => {
      const { container } = renderComponent({ error: "Ingresá qué se hizo." });
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("line (R9, RN2)", () => {
    const getLine = (container: HTMLElement): Element | null =>
      container.querySelector("#work-done-hint");

    it("should be a FieldHint with aria-live polite and no icon with the hint", () => {
      const { container } = renderComponent();
      expect(getLine(container)?.className).toBe("field-hint");
      expect(getLine(container)).toHaveAttribute("aria-live", "polite");
      expect(getLine(container)?.querySelector("svg")).toBeNull();
    });

    it("should draw circle-alert of 16 px before the error", () => {
      const { container } = renderComponent({ error: "Ingresá qué se hizo." });
      expect(getLine(container)).toHaveClass("field-hint", "field-hint--error");
      expect(getLine(container)?.firstElementChild).toHaveClass(
        "icon",
        "icon--error",
        "lucide-circle-alert"
      );
    });

    it.each([
      ["Máximo 500 caracteres.", "x".repeat(500)],
      ["Máximo 20 renglones.", lines(20)],
    ])("should not draw an icon with %s", (text, initialValue) => {
      const { container } = renderComponent({ initialValue });
      expect(getLine(container)).toHaveTextContent(text);
      expect(getLine(container)?.className).toBe("field-hint");
      expect(getLine(container)?.querySelector("svg")).toBeNull();
    });
  });

  describe("limits", () => {
    it("should stop at 500 characters when typing", async () => {
      renderComponent({ initialValue: "x".repeat(499) });
      const user = userEvent.setup();
      await user.type(getTextarea(), "yz");
      expect(getTextarea().value).toBe(`${"x".repeat(499)}y`);
      expect(screen.getByText("Máximo 500 caracteres.")).toBeInTheDocument();
    });

    it("should keep the first 500 characters when pasting", async () => {
      renderComponent();
      const user = userEvent.setup();
      await user.click(getTextarea());
      await user.paste("p".repeat(600));
      expect(getTextarea().value).toBe("p".repeat(500));
      expect(screen.getByText("Máximo 500 caracteres.")).toBeInTheDocument();
    });

    it("should not add a line after 20 lines", async () => {
      renderComponent({ initialValue: lines(20) });
      const user = userEvent.setup();
      await user.type(getTextarea(), "{Enter}");
      expect(getTextarea().value).toBe(lines(20));
      expect(screen.getByText("Máximo 20 renglones.")).toBeInTheDocument();
    });

    it("should keep the first 20 lines when pasting 25", async () => {
      renderComponent();
      const user = userEvent.setup();
      await user.click(getTextarea());
      await user.paste(lines(25));
      expect(getTextarea().value).toBe(lines(20));
      expect(screen.getByText("Máximo 20 renglones.")).toBeInTheDocument();
    });
  });
});
