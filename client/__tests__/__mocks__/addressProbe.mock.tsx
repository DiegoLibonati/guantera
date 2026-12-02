import { useLocation } from "react-router";

import type { JSX } from "react";

export const AddressProbe = (): JSX.Element => {
  const { pathname, search } = useLocation();
  return <p hidden data-testid="address">{`${pathname}${search}`}</p>;
};
