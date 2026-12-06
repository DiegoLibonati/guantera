import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";

import ProfileSkeleton from "@/components/ProfileSkeleton/ProfileSkeleton";

describe("ProfileSkeleton", () => {
  it("should announce Cargando… in a status region, hidden from view", () => {
    render(<ProfileSkeleton />);
    const status = screen.getByRole("status");
    expect(status).toHaveTextContent("Cargando…");
    expect(screen.getByText("Cargando…")).toHaveClass("visually-hidden");
  });

  it("should draw a circle, a bar and two gray cards, hidden from screen readers", () => {
    const { container } = render(<ProfileSkeleton />);
    const blocks = [
      container.querySelector(".profile-skeleton__avatar"),
      container.querySelector(".profile-skeleton__bar"),
      ...Array.from(container.querySelectorAll(".profile-skeleton__card")),
    ];
    expect(blocks).toHaveLength(4);
    blocks.forEach((block) => {
      expect(block).not.toBeNull();
      expect(block?.closest('[aria-hidden="true"]')).not.toBeNull();
    });
    expect(container.querySelector(".profile-skeleton__card--email")).not.toBeNull();
    expect(container.querySelector(".profile-skeleton__card--password")).not.toBeNull();
  });

  it("should have no accessibility violations", async () => {
    const { container } = render(<ProfileSkeleton />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
