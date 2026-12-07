import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { Pencil, Trash2 } from "lucide-react";

import type { RenderResult } from "@testing-library/react";
import type { IconButtonProps } from "@/types/props";

import IconButton from "@/components/IconButton/IconButton";

import { HOVER_QUERY } from "@/constants/vars";

import { setMediaQuery } from "@tests/__mocks__/matchMedia.mock";

const LABEL = "Editar service del 15/03/2026 a 45.000 km";

const mockOnClick = jest.fn();

const renderComponent = (props: Partial<IconButtonProps> = {}): RenderResult =>
  render(
    <IconButton
      id="service-record-5-edit"
      icon={Pencil}
      label={LABEL}
      variant="text"
      onClick={mockOnClick}
      {...props}
    />
  );

describe("IconButton", () => {
  it("should be a button with its id, named by label and without visible text", () => {
    renderComponent();
    const button = screen.getByRole("button", { name: LABEL });
    expect(button).toHaveAttribute("id", "service-record-5-edit");
    expect(button).toHaveAttribute("type", "button");
    expect(button).toHaveAttribute("aria-label", LABEL);
    expect(button).toHaveTextContent(/^$/);
  });

  it("should have the classes of Action, icon-button and className", () => {
    renderComponent({ className: "window__close" });
    expect(screen.getByRole("button").className).toBe(
      "action action--text icon-button window__close"
    );
  });

  it("should draw the icon with Icon at 20 px", () => {
    renderComponent();
    const icon = screen.getByRole("button").querySelector("svg");
    expect(icon).toHaveClass("icon", "icon--control", "lucide-pencil");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon).toHaveAttribute("stroke-width", "2.1");
  });

  it.each(["text", "dangerText", "secondary"] as const)(
    "should put the class of the variant %s",
    (variant) => {
      renderComponent({ variant });
      expect(screen.getByRole("button")).toHaveClass("action", `action--${variant}`, "icon-button");
    }
  );

  it("should call onClick with the button as currentTarget", async () => {
    let target: EventTarget | null = null;
    mockOnClick.mockImplementation((event: React.MouseEvent<HTMLButtonElement>) => {
      target = event.currentTarget;
    });
    renderComponent();
    const user = userEvent.setup();

    await user.click(screen.getByRole("button"));

    expect(mockOnClick).toHaveBeenCalledTimes(1);
    expect(target).toBe(screen.getByRole("button"));
  });

  it("should have aria-disabled and ignore clicks with ariaDisabled", async () => {
    renderComponent({ ariaDisabled: true });
    const user = userEvent.setup();
    const button = screen.getByRole("button");

    await user.click(button);

    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(mockOnClick).not.toHaveBeenCalled();
  });

  it("should not have aria-disabled without ariaDisabled", () => {
    renderComponent();
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-disabled");
  });

  it("should pass ariaControls to aria-controls", () => {
    render(
      <>
        <input id="password" aria-label="Contraseña" />
        <IconButton
          id="password-toggle"
          icon={Pencil}
          label="Mostrar contraseña"
          variant="text"
          ariaControls="password"
        />
      </>
    );
    expect(screen.getByRole("button")).toHaveAttribute("aria-controls", "password");
  });

  describe("tooltip", () => {
    beforeEach(() => {
      jest.useFakeTimers();
      setMediaQuery(HOVER_QUERY, true);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it("should show the label after 500 ms with the mouse", async () => {
      renderComponent();
      const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

      await user.hover(screen.getByRole("button"));
      act(() => {
        jest.advanceTimersByTime(500);
      });

      expect(document.querySelector(".tooltip")).toHaveTextContent(LABEL);
    });
  });

  it.each([
    ["text", Pencil],
    ["dangerText", Trash2],
    ["secondary", Pencil],
  ] as const)("should have no accessibility violations with %s", async (variant, icon) => {
    const { container } = renderComponent({ variant, icon });
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should have no accessibility violations with ariaDisabled", async () => {
    const { container } = renderComponent({ ariaDisabled: true });
    expect(await axe(container)).toHaveNoViolations();
  });
});
