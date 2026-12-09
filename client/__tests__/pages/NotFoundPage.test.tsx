import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";

import NotFoundPage from "@/pages/NotFoundPage/NotFoundPage";

const BackButton = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        void navigate(-1);
      }}
    >
      atrás
    </button>
  );
};

const renderPage = (): RenderResult =>
  render(
    <MemoryRouter initialEntries={["/vehicles", "/x"]} initialIndex={1}>
      <Routes>
        <Route path="/vehicles" element={<p>inicio</p>} />
        <Route path="/x" element={<NotFoundPage />} />
      </Routes>
    </MemoryRouter>
  );

describe("NotFoundPage", () => {
  it("should show the state of RN9 with its title focused", () => {
    const { container } = renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: "No encontramos lo que buscás." })
    ).toHaveFocus();
    expect(screen.getByText("Puede que se haya eliminado.")).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelector("main")).toHaveClass("screen");
  });

  it("should draw file-question-mark and no icon in Ir a Mis vehículos (CA21)", () => {
    const { container } = renderPage();
    expect(container.querySelector("svg.lucide-file-question-mark")).toHaveClass("icon--state");
    expect(
      screen.getByRole("link", { name: "Ir a Mis vehículos" }).querySelector("svg")
    ).toBeNull();
  });

  it("should have Ir a Mis vehículos as a primary link to /vehicles", () => {
    renderPage();
    const link = screen.getByRole("link", { name: "Ir a Mis vehículos" });
    expect(link).toHaveAttribute("href", "/vehicles");
    expect(link).toHaveClass("action", "action--primary");
  });

  it("should replace the address with /vehicles using Ir a Mis vehículos (CL8 de v3)", async () => {
    render(
      <MemoryRouter initialEntries={["/anterior", "/x"]} initialIndex={1}>
        <Routes>
          <Route path="/vehicles" element={<BackButton />} />
          <Route path="/anterior" element={<p>anterior</p>} />
          <Route path="/x" element={<NotFoundPage />} />
        </Routes>
      </MemoryRouter>
    );
    const user = userEvent.setup();
    await user.click(screen.getByRole("link", { name: "Ir a Mis vehículos" }));
    await user.click(screen.getByRole("button", { name: "atrás" }));
    expect(screen.getByText("anterior")).toBeInTheDocument();
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderPage();
    expect(await axe(container)).toHaveNoViolations();
  });
});
