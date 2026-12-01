import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";

import SkeletonList from "@/components/SkeletonList/SkeletonList";

describe("SkeletonList", () => {
  it("should announce Cargando… in a status region, hidden from view", () => {
    render(<SkeletonList variant="vehicle" />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Cargando…");
    expect(screen.getByText("Cargando…")).toHaveClass("visually-hidden");
  });

  it.each(["vehicle", "service"] as const)(
    "should draw 3 gray cards with the shape of %s, hidden from screen readers",
    (variant) => {
      const { container } = render(<SkeletonList variant={variant} />);
      const cards = container.querySelectorAll(".skeleton-list__card");
      expect(cards).toHaveLength(3);
      expect(container.querySelector(".skeleton-list")).toHaveClass(`skeleton-list--${variant}`);
      cards.forEach((card) => {
        expect(card.closest('[aria-hidden="true"]')).not.toBeNull();
      });
    }
  );

  it.each(["vehicle", "service"] as const)(
    "should have no accessibility violations with %s",
    async (variant) => {
      const { container } = render(<SkeletonList variant={variant} />);
      expect(await axe(container)).toHaveNoViolations();
    }
  );
});
