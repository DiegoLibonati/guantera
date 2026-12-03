import { useCallback, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router";

import type { ListView } from "@/types/app";
import type { UseListAddress, UseListAddressOptions } from "@/types/hooks";

import { listAddress } from "@/helpers/listAddress";

const { readListView, toListSearch, isSameView } = listAddress;

const isConfirmEntry = (state: unknown): boolean =>
  typeof state === "object" && state !== null && "confirm" in state;

export const useListAddress = ({
  path,
  shown,
  onAddressChange,
}: UseListAddressOptions): UseListAddress => {
  const location = useLocation();
  const { pathname, search } = location;
  const state: unknown = location.state;
  const navigate = useNavigate();
  const address = readListView(search);
  const askedRef = useRef<ListView>(address);
  const seenRef = useRef<ListView | null>(null);
  const shownRef = useRef<ListView | null>(null);
  const onAddressChangeRef = useRef(onAddressChange);
  const { page, year } = address;

  useEffect(() => {
    onAddressChangeRef.current = onAddressChange;
  });

  useEffect(() => {
    const view = { page, year };
    const seen = seenRef.current;
    seenRef.current = view;
    if (seen === null || isSameView(seen, view) || isSameView(view, askedRef.current)) return;
    askedRef.current = view;
    onAddressChangeRef.current(view);
  }, [page, year]);

  useEffect(() => {
    if (shown !== null && shown !== shownRef.current) {
      shownRef.current = shown;
      askedRef.current = shown;
    }
    if (pathname !== path || isConfirmEntry(state)) return;
    const target = toListSearch(askedRef.current);
    if (target !== search) void navigate({ pathname, search: target }, { replace: true, state });
  }, [shown, path, pathname, search, state, navigate]);

  const ask = useCallback(
    (view: ListView): void => {
      askedRef.current = view;
      const target = toListSearch(view);
      if (target !== search) void navigate({ pathname, search: target }, { replace: true, state });
    },
    [navigate, pathname, search, state]
  );

  return { address, ask };
};
