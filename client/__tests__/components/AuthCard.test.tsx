import { render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { Link2Off } from "lucide-react";

import AuthCard from "@/components/AuthCard/AuthCard";

describe("AuthCard", () => {
  it("should show Guantera in a paragraph and the tagline (FR-006)", () => {
    render(
      <AuthCard title="Iniciá sesión">
        <p>Contenido</p>
      </AuthCard>
    );
    expect(screen.getByText("Guantera").tagName).toBe("P");
    expect(screen.getByText("Tu libreta de services, siempre a mano.")).toBeInTheDocument();
  });

  it("should put the title in an h1 that can receive the focus, and the content", () => {
    render(
      <AuthCard title="Iniciá sesión">
        <p>Contenido</p>
      </AuthCard>
    );
    const title = screen.getByRole("heading", { level: 1, name: "Iniciá sesión" });
    expect(title).toHaveAttribute("tabindex", "-1");
    expect(screen.getByText("Contenido")).toBeInTheDocument();
  });

  it("should not draw its h1 without a title, and should still draw the content", () => {
    render(
      <AuthCard>
        <h1>Título de adentro</h1>
        <p>Contenido</p>
      </AuthCard>
    );
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(
      screen.getByRole("heading", { level: 1, name: "Título de adentro" })
    ).toBeInTheDocument();
    expect(screen.getByText("Contenido")).toBeInTheDocument();
    expect(document.querySelector(".auth-card__title")).toBeNull();
  });

  it("should have no accessibility violations without a title", async () => {
    const { container } = render(
      <AuthCard>
        <h1>Título de adentro</h1>
      </AuthCard>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  describe("with icon and text (CA21, R10)", () => {
    const renderState = (): ReturnType<typeof render> =>
      render(
        <AuthCard
          title="Este enlace ya no sirve"
          icon={Link2Off}
          text="Venció o ya se usó. Pedí uno nuevo para crear tu contraseña."
        >
          <a href="/recuperar-contrasena">Pedir un enlace nuevo</a>
        </AuthCard>
      );

    it("should draw the icon, the h1 and the text inside auth-card__state", () => {
      const { container } = renderState();
      const state = container.querySelector(".auth-card__state");
      const icon = state?.firstElementChild;
      expect(icon?.tagName.toLowerCase()).toBe("svg");
      expect(icon).toHaveClass("icon", "icon--state", "lucide-link-2-off");
      expect(icon).toHaveAttribute("aria-hidden", "true");
      expect(icon?.nextElementSibling).toBe(
        screen.getByRole("heading", { level: 1, name: "Este enlace ya no sirve" })
      );
      expect(state?.lastElementChild?.tagName).toBe("P");
      expect(state?.lastElementChild).toHaveTextContent(
        "Venció o ya se usó. Pedí uno nuevo para crear tu contraseña."
      );
    });

    it("should keep Guantera, the tagline and the children without icons", () => {
      renderState();
      expect(screen.getByText("Guantera").querySelector("svg")).toBeNull();
      expect(
        screen.getByText("Tu libreta de services, siempre a mano.").querySelector("svg")
      ).toBeNull();
      expect(screen.getByRole("link", { name: "Pedir un enlace nuevo" })).toBeInTheDocument();
    });

    it("should have no accessibility violations", async () => {
      const { container } = renderState();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  it("should not draw auth-card__state without icon", () => {
    const { container } = render(
      <AuthCard title="Iniciá sesión">
        <p>Contenido</p>
      </AuthCard>
    );
    expect(container.querySelector(".auth-card__state")).toBeNull();
    expect(container.querySelector("svg")).toBeNull();
  });

  it("should forward headingRef to the h1", () => {
    const ref = { current: null as HTMLHeadingElement | null };
    render(
      <AuthCard title="Iniciá sesión" headingRef={ref}>
        <p>Contenido</p>
      </AuthCard>
    );
    expect(ref.current).toBe(screen.getByRole("heading", { level: 1 }));
  });

  it("should show a gray block and Cargando… while loading, without title nor content (FR-015)", () => {
    const { container } = render(
      <AuthCard title="Creá una contraseña nueva" loading>
        <p>Contenido</p>
      </AuthCard>
    );
    expect(screen.getByText("Guantera")).toBeInTheDocument();
    expect(screen.getByText("Tu libreta de services, siempre a mano.")).toBeInTheDocument();
    expect(container.querySelector(".auth-card__skeleton")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
    expect(screen.queryByText("Contenido")).not.toBeInTheDocument();
  });

  it("should have no accessibility violations", async () => {
    const { container } = render(
      <AuthCard title="Iniciá sesión">
        <p>Contenido</p>
      </AuthCard>
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it("should have no accessibility violations while loading", async () => {
    const { container } = render(
      <AuthCard title="Iniciá sesión" loading>
        <p>Contenido</p>
      </AuthCard>
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
