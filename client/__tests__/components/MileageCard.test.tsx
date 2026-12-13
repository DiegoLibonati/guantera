import { render, screen, within } from "@testing-library/react";
import { axe } from "jest-axe";

import type { RenderResult } from "@testing-library/react";
import type { CurrentMileage } from "@/types/app";

import MileageCard from "@/components/MileageCard/MileageCard";

import { expectNoIcon } from "@tests/__mocks__/icon.mock";

const MILEAGE: CurrentMileage = { km: 52300, date: "2026-12-08" };

const renderCard = (mileage: CurrentMileage | null): RenderResult =>
  render(<MileageCard mileage={mileage} />);

const getList = (): HTMLElement => {
  const list = document.querySelector("dl");
  if (!list) throw new Error("sin dl");
  return list;
};

describe("MileageCard", () => {
  describe("with current mileage (CA1, RN4)", () => {
    it("should read the label, the value and the date in a dl, in that order", () => {
      renderCard(MILEAGE);
      const list = getList();
      const items = Array.from(list.children);
      expect(items.map((item) => item.tagName.toLowerCase())).toEqual(["dt", "dd", "dd"]);
      expect(items.map((item) => item.textContent)).toEqual([
        "Kilometraje actual",
        "52.300 km",
        "Actualizado el 08/12/2026",
      ]);
    });

    it("should have only the data, without a button (RN4 of v10, CA11)", () => {
      const { container } = renderCard(MILEAGE);
      const card = container.firstElementChild;
      expect(card).toHaveClass("mileage-card");
      expect(card?.children).toHaveLength(1);
      expect(card?.firstElementChild).toBe(getList());
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("should use the classes of the label, the value and the date", () => {
      renderCard(MILEAGE);
      expect(screen.getByText("Kilometraje actual")).toHaveClass("mileage-card__label");
      expect(screen.getByText("52.300 km")).toHaveClass("mileage-card__value");
      expect(screen.getByText("Actualizado el 08/12/2026")).toHaveClass("mileage-card__date");
      expect(getList()).toHaveClass("mileage-card__data");
    });

    it("should group 2.000.000 km and show the date as DD/MM/AAAA", () => {
      renderCard({ km: 2000000, date: "2026-01-05" });
      expect(screen.getByText("2.000.000 km")).toBeInTheDocument();
      expect(screen.getByText("Actualizado el 05/01/2026")).toBeInTheDocument();
    });

    it("should show 0 km", () => {
      renderCard({ km: 0, date: "2026-12-08" });
      expect(screen.getByText("0 km")).toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderCard(MILEAGE);
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("without current mileage", () => {
    it("should show only Sin cargar after the label", () => {
      renderCard(null);
      const items = Array.from(getList().children);
      expect(items.map((item) => item.tagName.toLowerCase())).toEqual(["dt", "dd"]);
      expect(items.map((item) => item.textContent)).toEqual(["Kilometraje actual", "Sin cargar"]);
      expect(screen.getByText("Sin cargar")).toHaveClass("mileage-card__empty");
      expect(screen.queryByText(/Actualizado el/)).not.toBeInTheDocument();
      expect(screen.queryByText(/ km$/)).not.toBeInTheDocument();
    });

    it("should not have a button either (RN4 of v10, CA11)", () => {
      renderCard(null);
      expect(screen.queryByRole("button")).not.toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderCard(null);
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  it("should not draw icons in the label, the value, the date nor Sin cargar (RN2 of v7)", () => {
    const { unmount } = renderCard(MILEAGE);
    expectNoIcon(
      screen.getByText("Kilometraje actual"),
      screen.getByText("52.300 km"),
      screen.getByText("Actualizado el 08/12/2026"),
      getList()
    );
    unmount();
    renderCard(null);
    expectNoIcon(screen.getByText("Sin cargar"), getList());
    expect(within(getList()).queryAllByRole("img")).toEqual([]);
  });
});
