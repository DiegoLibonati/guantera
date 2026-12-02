import { ChevronDown, Search } from "lucide-react";

import type { JSX } from "react";
import type { ServiceRecordFiltersProps } from "@/types/props";

import Action from "@/components/Action/Action";

import { formatFilterCount } from "@/helpers/formatFilterCount";

import { texts } from "@/constants/texts";
import { SEARCH_QUERY_MAX_CHARS } from "@/constants/vars";

import "@/components/ServiceRecordFilters/ServiceRecordFilters.css";

const ServiceRecordFilters = ({
  query,
  onQueryChange,
  year,
  years,
  onYearChange,
  filtering,
  shown,
  total,
  onClear,
  searchRef,
}: ServiceRecordFiltersProps): JSX.Element => (
  <div className="service-record-filters">
    <div className="service-record-filters__fields">
      <div className="service-record-filters__search">
        <Search aria-hidden="true" strokeWidth={1.75} className="service-record-filters__icon" />
        <input
          id="service-record-search"
          type="search"
          ref={searchRef}
          className="service-record-filters__input"
          aria-label={texts.searchLabel}
          placeholder={texts.searchLabel}
          enterKeyHint="search"
          autoComplete="off"
          maxLength={SEARCH_QUERY_MAX_CHARS}
          value={query}
          onChange={(event) => {
            onQueryChange(event.target.value);
          }}
        />
      </div>
      <div className="service-record-filters__year-control">
        <select
          id="service-record-year"
          className="service-record-filters__year"
          aria-label={texts.yearLabel}
          value={year}
          onChange={(event) => {
            onYearChange(event.target.value);
          }}
        >
          <option value="">{texts.allYears}</option>
          {years.map((option) => (
            <option key={option} value={String(option)}>
              {option}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          strokeWidth={1.75}
          className="service-record-filters__year-icon"
        />
      </div>
    </div>
    {filtering && shown > 0 ? (
      <div className="service-record-filters__summary">
        <p role="status" className="service-record-filters__count">
          {formatFilterCount(shown, total)}
        </p>
        <Action id="clear-filters" variant="secondary" onClick={onClear}>
          {texts.clearFilters}
        </Action>
      </div>
    ) : null}
  </div>
);

export default ServiceRecordFilters;
