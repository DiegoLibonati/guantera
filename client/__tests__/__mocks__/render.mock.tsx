import { render } from "@testing-library/react";
import { StrictMode } from "react";
import { MemoryRouter } from "react-router";

import type { ReactNode } from "react";
import type { RenderResult } from "@testing-library/react";
import type { MemoryRouterProps } from "react-router";

import { GuanteraProvider } from "@/contexts/GuanteraContext/GuanteraProvider";
import { NoticeProvider } from "@/contexts/NoticeContext/NoticeProvider";
import { GuanteraRouter } from "@/router/GuanteraRouter";

import { AddressProbe } from "@tests/__mocks__/addressProbe.mock";

export const renderWithProvider = (
  ui: ReactNode,
  initialEntries: NonNullable<MemoryRouterProps["initialEntries"]> = ["/vehicles"],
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
  initialEntries: NonNullable<MemoryRouterProps["initialEntries"]> = ["/vehicles"],
  initialIndex = initialEntries.length - 1
): RenderResult => renderWithProvider(<GuanteraRouter />, initialEntries, initialIndex);

export const renderAppStrict = (
  initialEntries: NonNullable<MemoryRouterProps["initialEntries"]>,
  extra?: ReactNode
): RenderResult =>
  render(
    <StrictMode>
      <MemoryRouter initialEntries={initialEntries} initialIndex={initialEntries.length - 1}>
        <GuanteraProvider>
          <NoticeProvider>
            <GuanteraRouter />
            <AddressProbe />
            {extra}
          </NoticeProvider>
        </GuanteraProvider>
      </MemoryRouter>
    </StrictMode>
  );
