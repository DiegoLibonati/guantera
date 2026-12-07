import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { Car, WifiOff } from "lucide-react";
import { createRef } from "react";

import type { ReactNode } from "react";
import type { RenderResult } from "@testing-library/react";
import type { PagedListProps } from "@/types/props";

import Action from "@/components/Action/Action";
import PagedList from "@/components/PagedList/PagedList";
import SkeletonList from "@/components/SkeletonList/SkeletonList";
import StateCard from "@/components/StateCard/StateCard";

const mockOnPageChange = jest.fn();

const LIST = (
  <ul>
    <li>Uno</li>
    <li>Dos</li>
  </ul>
);

const renderComponent = (
  props: Partial<PagedListProps> = {},
  children: ReactNode = LIST
): RenderResult =>
  render(
    <PagedList page={2} pageCount={4} busy={false} onPageChange={mockOnPageChange} {...props}>
      {children}
    </PagedList>
  );

const contentOf = (container: HTMLElement): HTMLElement =>
  container.querySelector<HTMLElement>(".paged-list__content")!;

const placeContent = (content: HTMLElement, top: number): void => {
  jest.spyOn(content, "getBoundingClientRect").mockReturnValue({
    top,
    bottom: top + 400,
    left: 0,
    right: 320,
    width: 320,
    height: 400,
    x: 0,
    y: top,
    toJSON: () => ({}),
  });
};

describe("PagedList", () => {
  describe("rendering", () => {
    it("should render the children inside a focusable content and the paginator below", () => {
      const { container } = renderComponent();
      const list = container.querySelector(".paged-list")!;
      const content = contentOf(container);
      expect(content).toHaveAttribute("tabindex", "-1");
      expect(content).toContainElement(screen.getByText("Uno"));
      expect(Array.from(list.children).map((child) => child.className)).toEqual([
        "paged-list__content",
        "paginator",
      ]);
      expect(screen.getByText("Página 2 de 4")).toBeInTheDocument();
    });

    it("should render only the content with a single page", () => {
      const { container } = renderComponent({ page: 1, pageCount: 1 });
      expect(container.querySelector(".paginator")).not.toBeInTheDocument();
      expect(screen.getByText("Uno")).toBeInTheDocument();
    });

    it("should set aria-busy only while busy", () => {
      const { container, rerender } = renderComponent({ busy: true });
      expect(contentOf(container)).toHaveAttribute("aria-busy", "true");
      rerender(
        <PagedList page={2} pageCount={4} busy={false} onPageChange={mockOnPageChange}>
          {LIST}
        </PagedList>
      );
      expect(contentOf(container)).not.toHaveAttribute("aria-busy");
    });

    it("should keep the same content node when the children change", () => {
      const { container, rerender } = renderComponent();
      const content = contentOf(container);
      rerender(
        <PagedList page={2} pageCount={4} busy onPageChange={mockOnPageChange}>
          <SkeletonList variant="service" />
        </PagedList>
      );
      expect(contentOf(container)).toBe(content);
      rerender(
        <PagedList page={3} pageCount={4} busy={false} onPageChange={mockOnPageChange}>
          {LIST}
        </PagedList>
      );
      expect(contentOf(container)).toBe(content);
    });

    it("should point contentRef to the content", () => {
      const contentRef = createRef<HTMLDivElement>();
      const { container } = renderComponent({ contentRef });
      expect(contentRef.current).toBe(contentOf(container));
    });
  });

  describe("behavior", () => {
    it("should go back to the top of the screen without animation (RN7, CA15)", async () => {
      const user = userEvent.setup();
      const { container } = renderComponent();
      placeContent(contentOf(container), -300);
      const scroll = jest.spyOn(window, "scrollTo");
      await user.click(screen.getByRole("button", { name: "Página siguiente" }));
      expect(scroll).toHaveBeenCalledTimes(1);
      expect(scroll).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "instant" });
    });

    it("should go back to the top of the screen also when the start of the content is in view", async () => {
      const user = userEvent.setup();
      const { container } = renderComponent();
      placeContent(contentOf(container), 120);
      const scroll = jest.spyOn(window, "scrollTo");
      const scrollContent = jest.spyOn(Element.prototype, "scrollIntoView");
      await user.click(screen.getByRole("button", { name: "Página anterior" }));
      expect(scroll).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "instant" });
      expect(scrollContent).not.toHaveBeenCalled();
    });

    it("should focus the content without scrolling and then ask for the next page (CA19)", async () => {
      const user = userEvent.setup();
      const { container } = renderComponent();
      const content = contentOf(container);
      placeContent(content, -300);
      const scroll = jest.spyOn(window, "scrollTo");
      const focus = jest.spyOn(content, "focus");
      await user.click(screen.getByRole("button", { name: "Página siguiente" }));
      expect(focus).toHaveBeenCalledWith({ preventScroll: true });
      expect(content).toHaveFocus();
      expect(mockOnPageChange).toHaveBeenCalledTimes(1);
      expect(mockOnPageChange).toHaveBeenCalledWith(3);
      expect(scroll.mock.invocationCallOrder[0]!).toBeLessThan(focus.mock.invocationCallOrder[0]!);
      expect(focus.mock.invocationCallOrder[0]!).toBeLessThan(
        mockOnPageChange.mock.invocationCallOrder[0]!
      );
    });

    it("should ask for the previous page with Anterior", async () => {
      const user = userEvent.setup();
      const { container } = renderComponent();
      placeContent(contentOf(container), 0);
      await user.click(screen.getByRole("button", { name: "Página anterior" }));
      expect(mockOnPageChange).toHaveBeenCalledWith(1);
      expect(contentOf(container)).toHaveFocus();
    });

    it("should do nothing while busy", async () => {
      const user = userEvent.setup();
      const { container } = renderComponent({ busy: true });
      const content = contentOf(container);
      placeContent(content, -300);
      const scroll = jest.spyOn(window, "scrollTo");
      const focus = jest.spyOn(content, "focus");
      await user.click(screen.getByRole("button", { name: "Página siguiente" }));
      await user.click(screen.getByRole("button", { name: "Página anterior" }));
      expect(scroll).not.toHaveBeenCalled();
      expect(focus).not.toHaveBeenCalled();
      expect(mockOnPageChange).not.toHaveBeenCalled();
    });

    it("should use the given contentRef to focus", async () => {
      const user = userEvent.setup();
      const contentRef = createRef<HTMLDivElement>();
      renderComponent({ contentRef });
      placeContent(contentRef.current!, 0);
      await user.click(screen.getByRole("button", { name: "Página siguiente" }));
      expect(contentRef.current).toHaveFocus();
    });
  });

  describe("accessibility", () => {
    it.each([
      ["a list", LIST],
      ["the skeleton", <SkeletonList key="skeleton" variant="service" />],
      [
        "the load error",
        <StateCard
          key="error"
          icon={WifiOff}
          title="No se pudo cargar."
          text="Revisá tu conexión."
          action={
            <Action id="records-retry" variant="secondary">
              Reintentar
            </Action>
          }
        />,
      ],
      [
        "the empty state",
        <StateCard
          key="empty"
          icon={Car}
          title="Todavía no agregaste ningún vehículo."
          text="Agregá tu primer vehículo."
        />,
      ],
    ])("should have no axe violations with %s", async (_case, children) => {
      const { container } = renderComponent({}, children);
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
