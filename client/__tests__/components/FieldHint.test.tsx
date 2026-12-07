import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { FieldHintProps } from "@/types/props";

import FieldHint from "@/components/FieldHint/FieldHint";

const renderComponent = (props: Partial<FieldHintProps> = {}): RenderResult =>
  render(<FieldHint id="km-hint" text="Ingresá el kilometraje." error={false} {...props} />);

const getHint = (container: HTMLElement): HTMLElement => {
  const hint = container.querySelector<HTMLElement>("#km-hint");
  if (!hint) throw new Error("No hint");
  return hint;
};

describe("FieldHint", () => {
  it("should be a paragraph with its id, field-hint and the text", () => {
    const { container } = renderComponent();
    const hint = getHint(container);
    expect(hint.tagName).toBe("P");
    expect(hint.className).toBe("field-hint");
    expect(hint).toHaveTextContent("Ingresá el kilometraje.");
  });

  it("should draw circle-alert at 16 px before the text with error", () => {
    const { container } = renderComponent({ error: true });
    const hint = getHint(container);
    const icon = hint.querySelector("svg.lucide-circle-alert");
    expect(hint).toHaveClass("field-hint", "field-hint--error");
    expect(icon).toHaveClass("icon", "icon--error");
    expect(icon).toHaveAttribute("stroke-width", "2.625");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(hint.firstElementChild).toBe(icon);
    expect(hint).toHaveTextContent(/^Ingresá el kilometraje\.$/);
  });

  it("should not draw an icon without error", () => {
    const { container } = renderComponent();
    expect(getHint(container).querySelector("svg")).toBeNull();
  });

  it("should stay empty, without the icon, without text", () => {
    const { container } = renderComponent({ text: undefined, error: true });
    expect(getHint(container)).toBeEmptyDOMElement();
  });

  it("should be a polite live region with live", () => {
    const { container } = renderComponent({ live: true });
    expect(getHint(container)).toHaveAttribute("aria-live", "polite");
  });

  it("should not be a live region without live", () => {
    const { container } = renderComponent();
    expect(getHint(container)).not.toHaveAttribute("aria-live");
  });

  it("should have no accessibility violations", async () => {
    const { container } = render(
      <>
        <label htmlFor="km">Kilometraje</label>
        <input id="km" aria-describedby="km-hint" aria-invalid="true" />
        <FieldHint id="km-hint" text="Ingresá el kilometraje." error live />
      </>
    );
    expect(screen.getByLabelText("Kilometraje")).toHaveAccessibleDescription(
      "Ingresá el kilometraje."
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
