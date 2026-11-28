import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";

import WorkDoneField from "@/components/WorkDoneField/WorkDoneField";

interface HarnessProps {
  initialValue?: string;
  error?: string;
}

const Harness = ({ initialValue = "", error }: HarnessProps): JSX.Element => {
  const [value, setValue] = useState(initialValue);
  return <WorkDoneField id="work-done" value={value} onChange={setValue} error={error} />;
};

const renderComponent = (props: HarnessProps = {}): RenderResult => {
  return render(<Harness {...props} />);
};

const lines = (count: number): string => Array.from({ length: count }, () => "a").join("\n");

const getTextarea = (): HTMLTextAreaElement =>
  screen.getByLabelText<HTMLTextAreaElement>("Qué se hizo");

describe("WorkDoneField", () => {
  describe("rendering", () => {
    it("should label the textarea", () => {
      renderComponent();
      expect(getTextarea().tagName).toBe("TEXTAREA");
    });

    it("should announce limits in a polite live region", () => {
      const { container } = renderComponent({ initialValue: "x".repeat(500) });
      const live = container.querySelector('[aria-live="polite"]');
      expect(live).toHaveTextContent("Máximo 500 caracteres.");
    });

    it("should not show limit messages below the limits", () => {
      renderComponent({ initialValue: "hola" });
      expect(screen.queryByText("Máximo 500 caracteres.")).not.toBeInTheDocument();
      expect(screen.queryByText("Máximo 20 renglones.")).not.toBeInTheDocument();
    });

    it("should show the error and mark the textarea as invalid", () => {
      renderComponent({ error: "Ingresá qué se hizo." });
      const textarea = getTextarea();
      expect(screen.getByText("Ingresá qué se hizo.")).toBeInTheDocument();
      expect(textarea).toHaveAttribute("aria-invalid", "true");
      expect(textarea).toHaveAttribute("aria-describedby", "work-done-limit work-done-error");
      expect(textarea).toHaveAccessibleDescription(/Ingresá qué se hizo\./);
    });

    it("should not be invalid without error", () => {
      renderComponent();
      expect(getTextarea()).not.toHaveAttribute("aria-invalid");
      expect(getTextarea()).toHaveAttribute("aria-describedby", "work-done-limit");
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderComponent({ error: "Ingresá qué se hizo." });
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe("limits", () => {
    it("should stop at 500 characters when typing", async () => {
      renderComponent({ initialValue: "x".repeat(499) });
      const user = userEvent.setup();
      await user.type(getTextarea(), "yz");
      expect(getTextarea().value).toBe(`${"x".repeat(499)}y`);
      expect(screen.getByText("Máximo 500 caracteres.")).toBeInTheDocument();
    });

    it("should keep the first 500 characters when pasting", async () => {
      renderComponent();
      const user = userEvent.setup();
      await user.click(getTextarea());
      await user.paste("p".repeat(600));
      expect(getTextarea().value).toBe("p".repeat(500));
      expect(screen.getByText("Máximo 500 caracteres.")).toBeInTheDocument();
    });

    it("should not add a line after 20 lines", async () => {
      renderComponent({ initialValue: lines(20) });
      const user = userEvent.setup();
      await user.type(getTextarea(), "{Enter}");
      expect(getTextarea().value).toBe(lines(20));
      expect(screen.getByText("Máximo 20 renglones.")).toBeInTheDocument();
    });

    it("should keep the first 20 lines when pasting 25", async () => {
      renderComponent();
      const user = userEvent.setup();
      await user.click(getTextarea());
      await user.paste(lines(25));
      expect(getTextarea().value).toBe(lines(20));
      expect(screen.getByText("Máximo 20 renglones.")).toBeInTheDocument();
    });
  });
});
