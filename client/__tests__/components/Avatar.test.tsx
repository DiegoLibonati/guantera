import { render } from "@testing-library/react";
import { axe } from "jest-axe";

import Avatar from "@/components/Avatar/Avatar";

describe("Avatar", () => {
  it.each(["header", "profile"] as const)(
    "should draw a decorative svg with no text or title at the %s size",
    (size) => {
      const { container } = render(<Avatar size={size} />);
      const svg = container.querySelector("svg");
      expect(svg).not.toBeNull();
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(svg).toHaveAttribute("focusable", "false");
      expect(svg).toHaveClass("avatar", `avatar--${size}`);
      expect(svg?.querySelector("title")).toBeNull();
      expect(svg?.textContent).toBe("");
    }
  );

  it("should draw a filled circle and a head-and-shoulders silhouette clipped by it", () => {
    const { container } = render(<Avatar size="profile" />);
    const clipPath = container.querySelector("clipPath");
    expect(clipPath).not.toBeNull();
    expect(container.querySelector(".avatar__circle")).not.toBeNull();
    const silhouette = container.querySelector(".avatar__silhouette");
    expect(silhouette).toHaveAttribute("clip-path", `url(#${clipPath?.id ?? ""})`);
  });

  it("should not repeat any id when two avatars are on the same screen", () => {
    const { container } = render(
      <>
        <Avatar size="header" />
        <Avatar size="profile" />
      </>
    );
    const ids = Array.from(container.querySelectorAll("[id]")).map((element) => element.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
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
