import { createRoutesFromChildren } from "react-router";

import type { ReactElement, ReactNode } from "react";
import type { RouteObject } from "react-router";

import { GuanteraRouter } from "@/router/GuanteraRouter";

const RN3_ADDRESSES = [
  "/vehicles",
  "/vehicles/new",
  "/vehicles/:vehicleId",
  "/vehicles/:vehicleId/edit",
  "/vehicles/:vehicleId/mileage",
  "/vehicles/:vehicleId/services/new",
  "/vehicles/:vehicleId/services/:id/edit",
  "/profile",
  "/profile/email",
  "/profile/password",
  "/profile/delete-account",
  "/login",
  "/signup",
  "/verify-email",
  "/forgot-password",
  "/verify-email/confirm/:token",
  "/reset-password/:token",
  "/verify-email-change/:token",
  "*",
];

const joinPath = (parent: string, path: string): string => {
  if (path.startsWith("/") || parent === "") return path;
  return parent.endsWith("/") ? `${parent}${path}` : `${parent}/${path}`;
};

const collectAddresses = (routes: RouteObject[], parent = ""): string[] =>
  routes.flatMap((route) => {
    const address = route.path === undefined ? parent : joinPath(parent, route.path);
    const own = route.path === undefined ? [] : [address];
    return [...own, ...collectAddresses(route.children ?? [], address)];
  });

describe("GuanteraRouter addresses (RN3 of 008, FR-011)", () => {
  it("should have exactly the 18 addresses of RN3 of 008 and 009 and *", () => {
    const { props } = GuanteraRouter() as ReactElement<{ children: ReactNode }>;
    const addresses = collectAddresses(createRoutesFromChildren(props.children));
    expect([...addresses].sort()).toEqual([...RN3_ADDRESSES].sort());
  });
});
