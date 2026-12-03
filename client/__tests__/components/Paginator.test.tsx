import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { PaginatorProps } from "@/types/props";

import Paginator from "@/components/Paginator/Paginator";

const mockOnPrevious = jest.fn();
const mockOnNext = jest.fn();

const renderComponent = (props: Partial<PaginatorProps> = {}): RenderResult =>
  render(
    <Paginator
      page={1}
      pageCount={4}
      busy={false}
      onPrevious={mockOnPrevious}
      onNext={mockOnNext}
      {...props}
    />
  );

const previous = (): HTMLElement | null => screen.queryByRole("button", { name: "Anterior" });

const next = (): HTMLElement | null => screen.queryByRole("button", { name: "Siguiente" });

describe("Paginator", () => {
  describe("rendering", () => {
    it("should render nothing with a single page (FR-003, CL1)", () => {
      const { container } = renderComponent({ pageCount: 1 });
      expect(container).toBeEmptyDOMElement();
    });

    it("should show the status and Siguiente without Anterior on the first page (RN1)", () => {
      renderComponent({ page: 1, pageCount: 4 });
      expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
      expect(next()).toHaveAttribute("id", "paginator-next");
      expect(previous()).not.toBeInTheDocument();
    });

    it("should show Anterior without Siguiente on the last page (RN1)", () => {
      renderComponent({ page: 4, pageCount: 4 });
      expect(screen.getByText("Página 4 de 4")).toBeInTheDocument();
      expect(previous()).toHaveAttribute("id", "paginator-previous");
      expect(next()).not.toBeInTheDocument();
    });

    it("should show both buttons on a middle page", () => {
      renderComponent({ page: 2, pageCount: 4 });
      expect(previous()).toBeInTheDocument();
      expect(next()).toBeInTheDocument();
    });

    it.each([
      [1, 4],
      [2, 4],
      [4, 4],
    ])("should keep the three cells on page %i of %i", (page, pageCount) => {
      const { container } = renderComponent({ page, pageCount });
      const cells = Array.from(container.querySelector(".paginator")?.children ?? []);
      expect(cells.map((cell) => cell.className)).toEqual([
        "paginator__previous",
        "paginator__status",
        "paginator__next",
      ]);
    });

    it("should keep Siguiente in its own cell on the first page", () => {
      const { container } = renderComponent({ page: 1, pageCount: 4 });
      expect(container.querySelector(".paginator__previous")).toBeEmptyDOMElement();
      expect(container.querySelector(".paginator__next #paginator-next")).toBeInTheDocument();
    });

    it("should group thousands in the status (CL11)", () => {
      renderComponent({ page: 1, pageCount: 1000 });
      expect(screen.getByText("Página 1 de 1.000")).toBeInTheDocument();
    });

    it("should put the status in a polite atomic live paragraph", () => {
      renderComponent({ page: 2, pageCount: 4 });
      const status = screen.getByText("Página 2 de 4");
      expect(status.tagName).toBe("P");
      expect(status).toHaveClass("paginator__status");
      expect(status).toHaveAttribute("aria-live", "polite");
      expect(status).toHaveAttribute("aria-atomic", "true");
    });

    it("should use secondary actions without icons", () => {
      const { container } = renderComponent({ page: 2, pageCount: 4 });
      expect(previous()).toHaveClass("action", "action--secondary");
      expect(next()).toHaveClass("action", "action--secondary");
      expect(container.querySelector("svg")).not.toBeInTheDocument();
    });
  });

  describe("behavior", () => {
    it("should call onPrevious once when Anterior is pressed", async () => {
      const user = userEvent.setup();
      renderComponent({ page: 2, pageCount: 4 });
      await user.click(previous()!);
      expect(mockOnPrevious).toHaveBeenCalledTimes(1);
      expect(mockOnNext).not.toHaveBeenCalled();
    });

    it("should call onNext once when Siguiente is pressed", async () => {
      const user = userEvent.setup();
      renderComponent({ page: 2, pageCount: 4 });
      await user.click(next()!);
      expect(mockOnNext).toHaveBeenCalledTimes(1);
      expect(mockOnPrevious).not.toHaveBeenCalled();
    });

    it("should mark both buttons aria-disabled while busy, keep their text and ignore presses (RN7)", async () => {
      const user = userEvent.setup();
      renderComponent({ page: 2, pageCount: 4, busy: true });
      expect(previous()).toHaveAttribute("aria-disabled", "true");
      expect(next()).toHaveAttribute("aria-disabled", "true");
      expect(previous()).toHaveTextContent("Anterior");
      expect(next()).toHaveTextContent("Siguiente");
      await user.click(previous()!);
      await user.click(next()!);
      expect(mockOnPrevious).not.toHaveBeenCalled();
      expect(mockOnNext).not.toHaveBeenCalled();
    });

    it("should not mark the buttons aria-disabled when not busy", () => {
      renderComponent({ page: 2, pageCount: 4 });
      expect(previous()).not.toHaveAttribute("aria-disabled");
      expect(next()).not.toHaveAttribute("aria-disabled");
    });
  });

  describe("accessibility", () => {
    it.each([
      ["the first page", { page: 1, pageCount: 4 }],
      ["a middle page", { page: 2, pageCount: 4 }],
      ["the last page", { page: 4, pageCount: 4 }],
      ["busy", { page: 2, pageCount: 4, busy: true }],
    ])("should have no axe violations on %s", async (_case, props) => {
      const { container } = renderComponent(props);
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
