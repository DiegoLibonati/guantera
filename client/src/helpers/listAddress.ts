import type { ListView } from "@/types/app";

import {
  MAX_PAGE,
  MAX_SEARCH_YEAR,
  MIN_SEARCH_YEAR,
  PAGE_PARAM,
  YEAR_PARAM,
} from "@/constants/vars";

const PAGE_PATTERN = /^[1-9][0-9]*$/;

const YEAR_PATTERN = /^[0-9]{4}$/;

const readPage = (value: string | null): number => {
  if (value === null || !PAGE_PATTERN.test(value)) return 1;
  const page = Number(value);
  return page <= MAX_PAGE ? page : 1;
};

const readYear = (value: string | null): number | null => {
  if (value === null || !YEAR_PATTERN.test(value)) return null;
  const year = Number(value);
  return year >= MIN_SEARCH_YEAR && year <= MAX_SEARCH_YEAR ? year : null;
};

const readListView = (search: string): ListView => {
  const params = new URLSearchParams(search);
  return { page: readPage(params.get(PAGE_PARAM)), year: readYear(params.get(YEAR_PARAM)) };
};

const toListSearch = ({ page, year }: ListView): string => {
  const params = new URLSearchParams();
  if (page > 1) params.set(PAGE_PARAM, String(page));
  if (year !== null) params.set(YEAR_PARAM, String(year));
  const search = params.toString();
  return search === "" ? "" : `?${search}`;
};

const isSameView = (a: ListView, b: ListView): boolean => a.page === b.page && a.year === b.year;

export const listAddress = { readListView, toListSearch, isSameView };
