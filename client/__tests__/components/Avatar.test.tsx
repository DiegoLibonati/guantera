import { render } from "@testing-library/react";
import { axe } from "jest-axe";

import Avatar from "@/components/Avatar/Avatar";

describe("Avatar", () => {
  it.each([
    ["header", "icon--control", "2.1"],
    ["profile", "icon--avatar", "0.75"],
  ] as const)(
    "should be a hidden span with user-round at the %s size (CA22)",
    (size, iconClass, strokeWidth) => {
      const { container } = render(<Avatar size={size} />);
      const avatar = container.firstElementChild;
      expect(avatar?.tagName).toBe("SPAN");
      expect(avatar?.className).toBe(`avatar avatar--${size}`);
      expect(avatar).toHaveAttribute("aria-hidden", "true");
      const icon = avatar?.querySelector("svg.lucide-user-round");
      expect(icon).toHaveClass("icon", iconClass);
      expect(icon).toHaveAttribute("stroke-width", strokeWidth);
      expect(avatar?.querySelectorAll("svg")).toHaveLength(1);
      expect(avatar?.textContent).toBe("");
    }
  );

  it("should not draw its own clip path nor give any id", () => {
    const { container } = render(
      <>
        <Avatar size="header" />
        <Avatar size="profile" />
      </>
    );
    expect(container.querySelector("clipPath")).toBeNull();
    expect(container.querySelectorAll("[id]")).toHaveLength(0);
  });

  it.each(["header", "profile"] as const)(
    "should have no accessibility violations at the %s size",
    async (size) => {
      const { container } = render(<Avatar size={size} />);
      expect(await axe(container)).toHaveNoViolations();
    }
  );

  it("should have no accessibility violations with both sizes together", async () => {
    const { container } = render(
      <>
        <Avatar size="header" />
        <Avatar size="profile" />
      </>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
