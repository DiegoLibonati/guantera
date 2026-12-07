import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { Pencil } from "lucide-react";

import type { RenderResult } from "@testing-library/react";
import type { IconSize } from "@/types/app";
import type { IconProps } from "@/types/props";

import Icon from "@/components/Icon/Icon";

const renderComponent = (props: Partial<IconProps> = {}): RenderResult =>
  render(<Icon icon={Pencil} size="control" {...props} />);

const getSvg = (container: HTMLElement): SVGSVGElement => {
  const svg = container.querySelector("svg");
  if (!svg) throw new Error("No svg");
  return svg;
};

describe("Icon", () => {
  it.each([
    ["error", "16", "2.625"],
    ["control", "20", "2.1"],
    ["state", "32", "1.3125"],
    ["avatar", "56", "0.75"],
  ] as const)(
    "should draw %s at %s px with a stroke of 1.75 px on screen (stroke-width %s)",
    (size: IconSize, pixels, strokeWidth) => {
      const { container } = renderComponent({ size });
      const svg = getSvg(container);
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveAttribute("width", pixels);
      expect(svg).toHaveAttribute("height", pixels);
      expect(svg).toHaveAttribute("stroke-width", strokeWidth);
      expect(svg).toHaveClass("icon", `icon--${size}`);
    }
  );

  it("should have the class of the icon and the className it receives", () => {
    const { container } = renderComponent({ className: "action__icon" });
    expect(getSvg(container)).toHaveClass("icon", "icon--control", "action__icon", "lucide-pencil");
  });

  it("should not have text nor a title", () => {
    const { container } = renderComponent();
    const svg = getSvg(container);
    expect(svg).toHaveTextContent("");
    expect(svg.querySelector("title")).toBeNull();
  });

  it("should leave only the text as the name of a button with text", () => {
    render(
      <button type="button">
        <Icon icon={Pencil} size="control" />
        Corregir patente
      </button>
    );
    expect(screen.getByRole("button")).toHaveAccessibleName("Corregir patente");
  });

  it("should have no accessibility violations inside a button with text", async () => {
    const { container } = render(
      <button type="button">
        <Icon icon={Pencil} size="control" />
        Corregir patente
      </button>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
