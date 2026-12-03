import type { JSX } from "react";
import type { PaginatorProps } from "@/types/props";

import Action from "@/components/Action/Action";

import { groupThousands } from "@/helpers/groupThousands";

import { texts } from "@/constants/texts";

import "@/components/Paginator/Paginator.css";

const Paginator = ({
  page,
  pageCount,
  busy,
  onPrevious,
  onNext,
}: PaginatorProps): JSX.Element | null => {
  if (pageCount <= 1) return null;

  return (
    <div className="paginator">
      <div className="paginator__previous">
        {page > 1 ? (
          <Action
            id="paginator-previous"
            variant="secondary"
            ariaDisabled={busy}
            onClick={onPrevious}
          >
            {texts.previousPage}
          </Action>
        ) : null}
      </div>
      <p className="paginator__status" aria-live="polite" aria-atomic="true">
        {texts.pageStatus(groupThousands(page), groupThousands(pageCount))}
      </p>
      <div className="paginator__next">
        {page < pageCount ? (
          <Action id="paginator-next" variant="secondary" ariaDisabled={busy} onClick={onNext}>
            {texts.nextPage}
          </Action>
        ) : null}
      </div>
    </div>
  );
};

export default Paginator;
