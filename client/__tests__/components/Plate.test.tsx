import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";

import Plate from "@/components/Plate/Plate";

describe("Plate", () => {
  it("should show the plate", () => {
    render(<Plate plate="AB 123 CD" size="md" />);
    expect(screen.getByText("AB 123 CD")).toHaveClass("plate");
  });

  it.each(["md", "lg"] as const)("should put the class of size %s", (size) => {
    render(<Plate plate="AB 123 CD" size={size} />);
    expect(screen.getByText("AB 123 CD")).toHaveClass(`plate--${size}`);
  });

  it("should have no accessibility violations", async () => {
    const { container } = render(<Plate plate="AB 123 CD" size="lg" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
