import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router";

import type { ReactNode } from "react";
import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps } from "react-router";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import { NoticeProvider } from "@/contexts/NoticeContext/NoticeProvider";
import { GuanteraRouter } from "@/router/GuanteraRouter";

export const renderWithProvider = (
  ui: ReactNode,
  initialEntries: NonNullable<MemoryRouterProps["initialEntries"]> = ["/"],
  initialIndex = initialEntries.length - 1
): RenderResult =>
  render(
    <MemoryRouter initialEntries={initialEntries} initialIndex={initialIndex}>
      <GuanteraProvider>
        <NoticeProvider>{ui}</NoticeProvider>
      </GuanteraProvider>
    </MemoryRouter>
  );

export const renderApp = (
  initialEntries: NonNullable<MemoryRouterProps["initialEntries"]> = ["/"],
  initialIndex = initialEntries.length - 1
): RenderResult => renderWithProvider(<GuanteraRouter />, initialEntries, initialIndex);
