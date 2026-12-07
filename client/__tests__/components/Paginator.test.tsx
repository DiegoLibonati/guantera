import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { PaginatorProps } from "@/types/props";

import Paginator from "@/components/Paginator/Paginator";

import { HOVER_QUERY, WIDE_SCREEN_QUERY } from "@/constants/vars";

import { expectNoAnnouncedIcon } from "@tests/__mocks__/icon.mock";
import { setMediaQuery } from "@tests/__mocks__/matchMedia.mock";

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

const previous = (): HTMLElement | null =>
  screen.queryByRole("button", { name: "Página anterior" });

const next = (): HTMLElement | null => screen.queryByRole("button", { name: "Página siguiente" });

const widePrevious = (): HTMLElement | null => screen.queryByRole("button", { name: "Anterior" });

const wideNext = (): HTMLElement | null => screen.queryByRole("button", { name: "Siguiente" });

describe("Paginator", () => {
  describe("rendering", () => {
    it("should render nothing with a single page (FR-003, CL1)", () => {
      const { container } = renderComponent({ pageCount: 1 });
      expect(container).toBeEmptyDOMElement();
    });

    it("should show the two arrows without text around the status on a narrow screen (CA12)", () => {
      renderComponent({ page: 2, pageCount: 4 });
      const left = previous();
      const right = next();
      expect(left).toHaveAttribute("id", "paginator-previous");
      expect(right).toHaveAttribute("id", "paginator-next");
      expect(left).toHaveClass("action", "action--secondary", "icon-button");
      expect(right).toHaveClass("action", "action--secondary", "icon-button");
      expect(left).toHaveTextContent(/^$/);
      expect(right).toHaveTextContent(/^$/);
      expect(left?.querySelector("svg")).toHaveClass("lucide-chevron-left", "icon--control");
      expect(right?.querySelector("svg")).toHaveClass("lucide-chevron-right", "icon--control");
      expect(screen.getByText("Página 2 de 4")).toBeInTheDocument();
    });

    it("should show only Página siguiente on the first page, keeping the empty cell (RN6)", () => {
      const { container } = renderComponent({ page: 1, pageCount: 4 });
      expect(screen.getByText("Página 1 de 4")).toBeInTheDocument();
      expect(next()).toBeInTheDocument();
      expect(previous()).not.toBeInTheDocument();
      expect(container.querySelector(".paginator__previous")).toBeEmptyDOMElement();
      expect(container.querySelector(".paginator__next #paginator-next")).toBeInTheDocument();
    });

    it("should show only Página anterior on the last page, keeping the empty cell (RN6)", () => {
      const { container } = renderComponent({ page: 4, pageCount: 4 });
      expect(screen.getByText("Página 4 de 4")).toBeInTheDocument();
      expect(previous()).toBeInTheDocument();
      expect(next()).not.toBeInTheDocument();
      expect(container.querySelector(".paginator__next")).toBeEmptyDOMElement();
      expect(
        container.querySelector(".paginator__previous #paginator-previous")
      ).toBeInTheDocument();
    });

    it.each([
      [1, 4],
      [2, 4],
      [4, 4],
    ])("should keep the three cells on page %i of %i", (page, pageCount) => {
      const { container } = renderComponent({ page, pageCount });
      const cells = Array.from(
        container.querySelector(".paginator > .paginator__bar")?.children ?? []
      );
      expect(cells.map((cell) => cell.className)).toEqual([
        "paginator__previous",
        "paginator__status",
        "paginator__next",
      ]);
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
  });

  describe("from 640 px", () => {
    beforeEach(() => {
      setMediaQuery(WIDE_SCREEN_QUERY, true);
    });

    it("should show Anterior with the arrow before the text and Siguiente with the arrow after it", () => {
      renderComponent({ page: 2, pageCount: 4 });
      const left = widePrevious();
      const right = wideNext();
      expect(left).toHaveAttribute("id", "paginator-previous");
      expect(right).toHaveAttribute("id", "paginator-next");
      expect(left).toHaveClass("action", "action--secondary");
      expect(right).toHaveClass("action", "action--secondary", "action--icon-end");
      expect(left).not.toHaveClass("icon-button");
      expect(right).not.toHaveClass("icon-button");
      expect(left).toHaveTextContent(/^Anterior$/);
      expect(right).toHaveTextContent(/^Siguiente$/);
      expect(left?.firstElementChild).toHaveClass("lucide-chevron-left", "action__icon");
      expect(right?.lastElementChild).toHaveClass("lucide-chevron-right", "action__icon");
      expect(previous()).not.toBeInTheDocument();
      expect(next()).not.toBeInTheDocument();
    });

    it("should name Anterior and Siguiente exactly, announcing no icon (FR-007)", () => {
      const { container } = renderComponent({ page: 2, pageCount: 4 });
      expect(document.getElementById("paginator-previous")).toHaveAccessibleName("Anterior");
      expect(document.getElementById("paginator-next")).toHaveAccessibleName("Siguiente");
      expectNoAnnouncedIcon(container);
    });

    it("should keep the empty cell on the first page", () => {
      const { container } = renderComponent({ page: 1, pageCount: 4 });
      expect(container.querySelector(".paginator__previous")).toBeEmptyDOMElement();
      expect(wideNext()).toBeInTheDocument();
    });
  });

  it("should change the buttons when the width changes with the paginator on screen", () => {
    renderComponent({ page: 2, pageCount: 4 });
    expect(next()).toBeInTheDocument();

    act(() => {
      setMediaQuery(WIDE_SCREEN_QUERY, true);
    });
    expect(wideNext()).toBeInTheDocument();
    expect(widePrevious()).toBeInTheDocument();
    expect(next()).not.toBeInTheDocument();

    act(() => {
      setMediaQuery(WIDE_SCREEN_QUERY, false);
    });
    expect(next()).toBeInTheDocument();
    expect(previous()).toBeInTheDocument();
    expect(wideNext()).not.toBeInTheDocument();
  });

  describe("behavior", () => {
    it("should call onPrevious once when Página anterior is pressed", async () => {
      const user = userEvent.setup();
      renderComponent({ page: 2, pageCount: 4 });
      await user.click(previous()!);
      expect(mockOnPrevious).toHaveBeenCalledTimes(1);
      expect(mockOnNext).not.toHaveBeenCalled();
    });

    it("should call onNext once when Página siguiente is pressed", async () => {
      const user = userEvent.setup();
      renderComponent({ page: 2, pageCount: 4 });
      await user.click(next()!);
      expect(mockOnNext).toHaveBeenCalledTimes(1);
      expect(mockOnPrevious).not.toHaveBeenCalled();
    });

    it("should call onPrevious and onNext from 640 px", async () => {
      setMediaQuery(WIDE_SCREEN_QUERY, true);
      const user = userEvent.setup();
      renderComponent({ page: 2, pageCount: 4 });
      await user.click(widePrevious()!);
      await user.click(wideNext()!);
      expect(mockOnPrevious).toHaveBeenCalledTimes(1);
      expect(mockOnNext).toHaveBeenCalledTimes(1);
    });

    it.each([
      ["a narrow screen", false, previous, next],
      ["640 px", true, widePrevious, wideNext],
    ])(
      "should mark both buttons aria-disabled while busy on %s and ignore presses (RN7)",
      async (_case, wide, getPrevious, getNext) => {
        setMediaQuery(WIDE_SCREEN_QUERY, wide);
        const user = userEvent.setup();
        renderComponent({ page: 2, pageCount: 4, busy: true });
        expect(getPrevious()).toHaveAttribute("aria-disabled", "true");
        expect(getNext()).toHaveAttribute("aria-disabled", "true");
        await user.click(getPrevious()!);
        await user.click(getNext()!);
        expect(mockOnPrevious).not.toHaveBeenCalled();
        expect(mockOnNext).not.toHaveBeenCalled();
      }
    );

    it("should not mark the buttons aria-disabled when not busy", () => {
      renderComponent({ page: 2, pageCount: 4 });
      expect(previous()).not.toHaveAttribute("aria-disabled");
      expect(next()).not.toHaveAttribute("aria-disabled");
    });
  });

  describe("tooltip", () => {
    beforeEach(() => {
      jest.useFakeTimers();
      setMediaQuery(HOVER_QUERY, true);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should show Página siguiente with the mouse on a narrow screen", async () => {
      renderComponent({ page: 2, pageCount: 4 });
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      await user.hover(next()!);
      act(() => {
        jest.advanceTimersByTime(500);
      });

      expect(document.querySelector(".tooltip")).toHaveTextContent("Página siguiente");
    });

    it("should not have a tooltip on Siguiente from 640 px (FR-003)", async () => {
      setMediaQuery(WIDE_SCREEN_QUERY, true);
      renderComponent({ page: 2, pageCount: 4 });
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      await user.hover(wideNext()!);
      act(() => {
        jest.advanceTimersByTime(1000);
      });

      expect(document.querySelector(".tooltip")).not.toBeInTheDocument();
    });
  });

  describe("accessibility", () => {
    it.each([
      ["the first page", { page: 1, pageCount: 4 }],
      ["a middle page", { page: 2, pageCount: 4 }],
      ["the last page", { page: 4, pageCount: 4 }],
      ["busy", { page: 2, pageCount: 4, busy: true }],
    ])("should have no axe violations on %s on a narrow screen", async (_case, props) => {
      const { container } = renderComponent(props);
      expect(await axe(container)).toHaveNoViolations();
    });

    it.each([
      ["a middle page", { page: 2, pageCount: 4 }],
      ["busy", { page: 2, pageCount: 4, busy: true }],
    ])("should have no axe violations on %s from 640 px", async (_case, props) => {
      setMediaQuery(WIDE_SCREEN_QUERY, true);
      const { container } = renderComponent(props);
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
