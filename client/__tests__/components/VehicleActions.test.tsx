import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { MemoryRouter } from "react-router";

import type { RenderResult } from "@testing-library/react";
import type { VehicleActionsProps } from "@/types/props";

import VehicleActions from "@/components/VehicleActions/VehicleActions";

import { DESKTOP_QUERY, WIDE_SCREEN_QUERY } from "@/constants/vars";

import { setMediaQuery } from "@tests/__mocks__/matchMedia.mock";

const mockOnAddRecord = jest.fn();
const mockOnUpdateMileage = jest.fn();
const mockOnDownload = jest.fn();
const mockOnEditPlate = jest.fn();
const mockOnDeleteVehicle = jest.fn();

const renderBar = (props: Partial<VehicleActionsProps> = {}): RenderResult => {
  const defaultProps: VehicleActionsProps = {
    plate: "AB 123 CD",
    hasRecords: true,
    downloading: false,
    onAddRecord: mockOnAddRecord,
    onUpdateMileage: mockOnUpdateMileage,
    onDownload: mockOnDownload,
    onEditPlate: mockOnEditPlate,
    onDeleteVehicle: mockOnDeleteVehicle,
    ...props,
  };
  return render(
    <MemoryRouter initialEntries={["/vehicles/42"]}>
      <VehicleActions {...defaultProps} />
    </MemoryRouter>
  );
};

const setTablet = (): void => {
  setMediaQuery(WIDE_SCREEN_QUERY, true);
};

const setDesktop = (): void => {
  setMediaQuery(WIDE_SCREEN_QUERY, true);
  setMediaQuery(DESKTOP_QUERY, true);
};

const idsIn = (element: Element | null): string[] =>
  Array.from(element?.querySelectorAll("button:not([role='menuitem'])") ?? []).map(
    (button) => button.id
  );

const menuButton = (): HTMLElement =>
  screen.getByRole("button", { name: "Más acciones para AB 123 CD" });

const openMenu = async (): Promise<void> => {
  await userEvent.setup().click(menuButton());
  await waitFor(() => {
    expect(screen.getByRole("menuitem", { name: "Corregir patente" })).toHaveFocus();
  });
};

const getBar = (container: HTMLElement): HTMLElement => {
  const bar = container.querySelector<HTMLElement>(".vehicle-actions");
  if (!bar) throw new Error("The bar is not rendered");
  return bar;
};

const shortText = (button: HTMLElement): string | null | undefined =>
  button.querySelector('span[aria-hidden="true"]')?.textContent;

describe("VehicleActions", () => {
  describe("on a phone (every query false)", () => {
    it("should put Agregar service in the row and the other two in the pair, in that order", () => {
      const { container } = renderBar();
      const bar = getBar(container);
      expect(Array.from(bar.children).map((child) => child.className)).toEqual([
        "vehicle-actions__row",
        "vehicle-actions__pair",
      ]);
      expect(idsIn(bar.querySelector(".vehicle-actions__row"))).toEqual([
        "add-record",
        "vehicle-menu-button",
      ]);
      expect(idsIn(bar.querySelector(".vehicle-actions__pair"))).toEqual([
        "update-mileage",
        "download-logbook",
      ]);
    });

    it("should show Kilometraje and Libreta, named with the full text (CA5, FR-007)", () => {
      renderBar();
      const mileage = screen.getByRole("button", { name: "Actualizar kilometraje" });
      const logbook = screen.getByRole("button", { name: "Descargar libreta" });
      expect(shortText(mileage)).toBe("Kilometraje");
      expect(shortText(logbook)).toBe("Libreta");
      expect(mileage.querySelector(".visually-hidden")).toHaveTextContent(
        /^Actualizar kilometraje$/
      );
      expect(logbook.querySelector(".visually-hidden")).toHaveTextContent(/^Descargar libreta$/);
    });

    it("should keep Agregar service with its full text", () => {
      renderBar();
      const add = screen.getByRole("button", { name: "Agregar service" });
      expect(add.querySelector('span[aria-hidden="true"]')).toBeNull();
      expect(add).toHaveTextContent(/^Agregar service$/);
    });
  });

  describe("on a tablet (WIDE_SCREEN_QUERY true)", () => {
    it("should keep the two rows", () => {
      setTablet();
      const { container } = renderBar();
      expect(idsIn(container.querySelector(".vehicle-actions__row"))).toEqual([
        "add-record",
        "vehicle-menu-button",
      ]);
      expect(idsIn(container.querySelector(".vehicle-actions__pair"))).toEqual([
        "update-mileage",
        "download-logbook",
      ]);
    });

    it("should show the full texts, without a hidden span", () => {
      setTablet();
      const { container } = renderBar();
      expect(screen.getByRole("button", { name: "Actualizar kilometraje" })).toHaveTextContent(
        /^Actualizar kilometraje$/
      );
      expect(screen.getByRole("button", { name: "Descargar libreta" })).toHaveTextContent(
        /^Descargar libreta$/
      );
      expect(container.querySelector('span[aria-hidden="true"]')).toBeNull();
    });
  });

  describe("on a computer (both queries true)", () => {
    it("should put the three buttons in one row, in order, without the pair (CA3)", () => {
      setDesktop();
      const { container } = renderBar();
      const bar = getBar(container);
      expect(bar.children).toHaveLength(1);
      expect(idsIn(bar.querySelector(".vehicle-actions__row"))).toEqual([
        "add-record",
        "update-mileage",
        "download-logbook",
        "vehicle-menu-button",
      ]);
      expect(container.querySelector(".vehicle-actions__pair")).toBeNull();
    });

    it("should show the full texts", () => {
      setDesktop();
      const { container } = renderBar();
      expect(container.querySelector('span[aria-hidden="true"]')).toBeNull();
    });
  });

  it("should change the order when it crosses 64 rem and go back", () => {
    setTablet();
    const { container } = renderBar();
    expect(idsIn(container.querySelector(".vehicle-actions__row"))).toEqual([
      "add-record",
      "vehicle-menu-button",
    ]);

    act(() => {
      setMediaQuery(DESKTOP_QUERY, true);
    });
    expect(idsIn(container.querySelector(".vehicle-actions__row"))).toEqual([
      "add-record",
      "update-mileage",
      "download-logbook",
      "vehicle-menu-button",
    ]);
    expect(container.querySelector(".vehicle-actions__pair")).toBeNull();

    act(() => {
      setMediaQuery(DESKTOP_QUERY, false);
    });
    expect(idsIn(container.querySelector(".vehicle-actions__row"))).toEqual([
      "add-record",
      "vehicle-menu-button",
    ]);
    expect(idsIn(container.querySelector(".vehicle-actions__pair"))).toEqual([
      "update-mileage",
      "download-logbook",
    ]);
  });

  describe("types and icons (RN1)", () => {
    it.each([
      ["add-record", "action--primary", "lucide-plus"],
      ["update-mileage", "action--secondary", "lucide-gauge"],
      ["download-logbook", "action--secondary", "lucide-file-down"],
    ])("should give %s the class %s and the icon %s, before the text", (id, variant, icon) => {
      const { container } = renderBar();
      const button = container.querySelector(`#${id}`);
      expect(button).toHaveClass("action", variant);
      const svg = button?.firstElementChild;
      expect(svg?.tagName.toLowerCase()).toBe("svg");
      expect(svg).toHaveClass(icon);
      expect(svg).toHaveAttribute("aria-hidden", "true");
      expect(button?.querySelectorAll("svg")).toHaveLength(1);
    });

    it("should have a single primary button", () => {
      const { container } = renderBar();
      expect(container.querySelectorAll(".action--primary")).toHaveLength(1);
    });
  });

  describe("while it builds the logbook (CL12)", () => {
    it("should show Preparando… on a phone, named Preparando libreta…", () => {
      const { container } = renderBar({ downloading: true });
      const button = screen.getByRole("button", { name: "Preparando libreta…" });
      expect(button).toHaveAttribute("id", "download-logbook");
      expect(button).toHaveAttribute("aria-disabled", "true");
      expect(shortText(button)).toBe("Preparando…");
      const region = container.querySelector('[aria-live="polite"]:not(:empty)');
      expect(region).toHaveTextContent("Preparando libreta…");
    });

    it("should say Preparando libreta… on a tablet", () => {
      setTablet();
      renderBar({ downloading: true });
      expect(screen.getByRole("button", { name: "Preparando libreta…" })).toHaveTextContent(
        /^Preparando libreta…$/
      );
    });

    it("should not call onDownload", async () => {
      renderBar({ downloading: true });
      await userEvent.setup().click(screen.getByRole("button", { name: "Preparando libreta…" }));
      expect(mockOnDownload).not.toHaveBeenCalled();
    });
  });

  describe("without services (RN5)", () => {
    it.each([
      ["a phone", (): void => undefined],
      ["a tablet", setTablet],
      ["a computer", setDesktop],
    ])("should show only Actualizar kilometraje in the row on %s", (_width, setWidth) => {
      setWidth();
      const { container } = renderBar({ hasRecords: false });
      const bar = getBar(container);
      expect(bar.children).toHaveLength(1);
      expect(idsIn(bar.querySelector(".vehicle-actions__row"))).toEqual([
        "update-mileage",
        "vehicle-menu-button",
      ]);
      expect(screen.getByRole("button", { name: "Actualizar kilometraje" })).toHaveTextContent(
        /^Actualizar kilometraje$/
      );
      expect(container.querySelector('span[aria-hidden="true"]')).toBeNull();
    });
  });

  describe("actions", () => {
    it.each([
      ["Agregar service", mockOnAddRecord],
      ["Actualizar kilometraje", mockOnUpdateMileage],
      ["Descargar libreta", mockOnDownload],
    ])("should call the function of %s", async (name, handler) => {
      renderBar();
      await userEvent.setup().click(screen.getByRole("button", { name }));
      expect(handler).toHaveBeenCalledTimes(1);
      const others = [mockOnAddRecord, mockOnUpdateMileage, mockOnDownload].filter(
        (other) => other !== handler
      );
      others.forEach((other) => {
        expect(other).not.toHaveBeenCalled();
      });
    });
  });

  describe("Más acciones (R6)", () => {
    it("should be named with the plate of the bar", () => {
      renderBar({ plate: "AC 456 EF" });
      expect(screen.getByRole("button", { name: "Más acciones para AC 456 EF" })).toHaveAttribute(
        "id",
        "vehicle-menu-button"
      );
    });

    it("should keep the same button, open, when it crosses 64 rem and goes back", async () => {
      setTablet();
      renderBar();
      await openMenu();
      const button = menuButton();

      act(() => {
        setMediaQuery(DESKTOP_QUERY, true);
      });
      expect(document.getElementById("vehicle-menu-button")).toBe(button);
      expect(button).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByRole("menu", { name: "Más acciones para AB 123 CD" })).toBeVisible();

      act(() => {
        setMediaQuery(DESKTOP_QUERY, false);
      });
      expect(document.getElementById("vehicle-menu-button")).toBe(button);
      expect(button).toHaveAttribute("aria-expanded", "true");
      expect(screen.getByRole("menu", { name: "Más acciones para AB 123 CD" })).toBeVisible();
    });

    it("should open while it builds the logbook (CL12)", async () => {
      renderBar({ downloading: true });
      await openMenu();
      expect(menuButton()).toHaveAttribute("aria-expanded", "true");
    });

    it("should pass the two options to the screen", async () => {
      renderBar();
      await openMenu();
      await userEvent.setup().click(screen.getByRole("menuitem", { name: "Corregir patente" }));
      await waitFor(() => {
        expect(mockOnEditPlate).toHaveBeenCalledTimes(1);
      });
      await openMenu();
      await userEvent.setup().click(screen.getByRole("menuitem", { name: "Eliminar vehículo" }));
      await waitFor(() => {
        expect(mockOnDeleteVehicle).toHaveBeenCalledWith(menuButton());
      });
    });

    it.each([
      ["a phone", (): void => undefined],
      ["a tablet", setTablet],
      ["a computer", setDesktop],
    ])(
      "should have no accessibility violations with the menu open on %s",
      async (_width, setWidth) => {
        setWidth();
        const { container } = renderBar();
        await openMenu();
        expect(await axe(container)).toHaveNoViolations();
      }
    );
  });

  describe("accessibility", () => {
    it.each([
      ["a phone", (): void => undefined],
      ["a tablet", setTablet],
      ["a computer", setDesktop],
    ])("should have no violations on %s", async (_width, setWidth) => {
      setWidth();
      const { container, unmount } = renderBar();
      expect(await axe(container)).toHaveNoViolations();
      unmount();
      const empty = renderBar({ hasRecords: false });
      expect(await axe(empty.container)).toHaveNoViolations();
      empty.unmount();
      const building = renderBar({ downloading: true });
      expect(await axe(building.container)).toHaveNoViolations();
    });
  });
});
