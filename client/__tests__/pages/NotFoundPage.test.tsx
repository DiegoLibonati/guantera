import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "jest-axe";
import { MemoryRouter, Route, Routes } from "react-router";

import type { RenderResult } from "@testing-library/react";

import NotFoundPage from "@/pages/NotFoundPage/NotFoundPage";

const renderPage = (): RenderResult =>
  render(
    <MemoryRouter initialEntries={["/", "/x"]} initialIndex={1}>
      <Routes>
        <Route path="/" element={<p>inicio</p>} />
        <Route path="/x" element={<NotFoundPage />} />
      </Routes>
    </MemoryRouter>
  );

describe("NotFoundPage", () => {
  it("should focus the heading", () => {
    renderPage();
    expect(
      screen.getByRole("heading", { level: 1, name: "No encontramos lo que buscás." })
    ).toHaveFocus();
  });

  it("should go to / with Ir al inicio", async () => {
    renderPage();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Ir al inicio" }));
    expect(screen.getByText("inicio")).toBeInTheDocument();
  });

  it("should have no accessibility violations", async () => {
    const { container } = renderPage();
    expect(await axe(container)).toHaveNoViolations();
  });
});
