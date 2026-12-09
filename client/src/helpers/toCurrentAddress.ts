import { generatePath, matchPath } from "react-router";

import type { Address } from "@/types/app";

import { LEGACY_ADDRESSES, LEGACY_PARAMS } from "@/constants/legacyAddresses";

const TRAILING_SLASHES = /\/+$/;

const toCurrentPathname = (pathname: string): string => {
  for (const { from, to } of LEGACY_ADDRESSES) {
    const match = matchPath(from, pathname);
    if (match !== null) return generatePath(to, match.params);
  }
  return pathname;
};

const withoutTrailingSlash = (pathname: string): string =>
  pathname.replace(TRAILING_SLASHES, "") || "/";

const toCurrentSearch = (search: string): string => {
  const params = new URLSearchParams(search);
  if (!LEGACY_PARAMS.some(({ from }) => params.has(from))) return search;
  const current = new URLSearchParams();
  params.forEach((value, key) => {
    const legacy = LEGACY_PARAMS.find(({ from }) => from === key);
    if (legacy === undefined) current.append(key, value);
    else if (!params.has(legacy.to)) current.append(legacy.to, value);
  });
  const text = current.toString();
  return text === "" ? "" : `?${text}`;
};

export const toCurrentAddress = ({ pathname, search }: Address): Address | null => {
  const current = {
    pathname: withoutTrailingSlash(toCurrentPathname(pathname)),
    search: toCurrentSearch(search),
  };
  if (current.pathname === pathname && current.search === search) return null;
  return current;
};
