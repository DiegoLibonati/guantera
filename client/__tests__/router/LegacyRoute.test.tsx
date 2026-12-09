import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router";

import type { JSX } from "react";
import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps } from "react-router";

import { LegacyRoute } from "@/router/LegacyRoute";

import { AddressProbe } from "@tests/__mocks__/addressProbe.mock";

const StateProbe = (): JSX.Element => {
  const { state } = useLocation();
  return (
    <p hidden data-testid="state">
      {JSON.stringify(state)}
    </p>
  );
};

const BackButton = (): JSX.Element => {
  const navigate = useNavigate();
  return (
    <button
      type="button"
      onClick={() => {
        void navigate(-1);
      }}
    >
      volver
    </button>
  );
};

const renderLegacy = (
  initialEntries: NonNullable<MemoryRouterProps["initialEntries"]>
): RenderResult =>
  render(
    <MemoryRouter initialEntries={initialEntries} initialIndex={initialEntries.length - 1}>
      <Routes>
        <Route element={<LegacyRoute />}>
          <Route path="/login" element={<p>login</p>} />
          <Route path="/vehicles" element={<p>vehicles</p>} />
          <Route path="/profile" element={<p>profile</p>} />
          <Route path="*" element={<p>other</p>} />
        </Route>
      </Routes>
      <AddressProbe />
      <StateProbe />
      <BackButton />
    </MemoryRouter>
  );

const currentAddress = (): string | null => screen.getByTestId("address").textContent;

const currentState = (): unknown => JSON.parse(screen.getByTestId("state").textContent);

describe("LegacyRoute", () => {
  it("should draw the child route of a new address without changing it", () => {
    renderLegacy(["/login"]);
    expect(screen.getByText("login")).toBeInTheDocument();
    expect(currentAddress()).toBe("/login");
  });

  it("should take /iniciar-sesion to /login", () => {
    renderLegacy(["/iniciar-sesion"]);
    expect(screen.getByText("login")).toBeInTheDocument();
    expect(currentAddress()).toBe("/login");
  });

  it("should replace the old address in the history (CL12)", () => {
    renderLegacy(["/vehicles", "/perfil"]);
    expect(screen.getByText("profile")).toBeInTheDocument();
    expect(currentAddress()).toBe("/profile");
    act(() => {
      screen.getByRole("button", { name: "volver" }).click();
    });
    expect(screen.getByText("vehicles")).toBeInTheDocument();
    expect(currentAddress()).toBe("/vehicles");
  });

  it("should keep the state of the old address", () => {
    renderLegacy(["/vehicles", { pathname: "/perfil", state: { notice: "sessionClosed" } }]);
    expect(currentAddress()).toBe("/profile");
    expect(currentState()).toEqual({ notice: "sessionClosed" });
  });

  it("should take /login/ to /login", () => {
    renderLegacy(["/login/"]);
    expect(screen.getByText("login")).toBeInTheDocument();
    expect(currentAddress()).toBe("/login");
  });

  it("should take / to /vehicles", () => {
    renderLegacy(["/"]);
    expect(screen.getByText("vehicles")).toBeInTheDocument();
    expect(currentAddress()).toBe("/vehicles");
  });

  it("should draw the * route for /eliminar-cuenta without changing the address", () => {
    renderLegacy(["/eliminar-cuenta"]);
    expect(screen.getByText("other")).toBeInTheDocument();
    expect(currentAddress()).toBe("/eliminar-cuenta");
  });

  it("should add entry to the state it brought when the old address is the first entry (R9)", () => {
    renderLegacy([{ pathname: "/perfil", state: { notice: "sessionClosed" } }]);
    expect(currentAddress()).toBe("/profile");
    expect(currentState()).toEqual({ notice: "sessionClosed", entry: true });
  });

  it("should not add entry when there is history before (R9)", () => {
    renderLegacy(["/vehicles", "/perfil"]);
    expect(currentAddress()).toBe("/profile");
    expect(currentState()).toBeNull();
  });
});
