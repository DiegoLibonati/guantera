import { ChevronLeft, ChevronRight } from "lucide-react";

import type { JSX } from "react";
import type { PaginatorProps } from "@/types/props";

import Action from "@/components/Action/Action";
import IconButton from "@/components/IconButton/IconButton";

import { useMediaQuery } from "@/hooks/useMediaQuery";

import { groupThousands } from "@/helpers/groupThousands";

import { texts } from "@/constants/texts";
import { WIDE_SCREEN_QUERY } from "@/constants/vars";

import "@/components/Paginator/Paginator.css";

const Paginator = ({
  page,
  pageCount,
  busy,
  onPrevious,
  onNext,
}: PaginatorProps): JSX.Element | null => {
  const wide = useMediaQuery(WIDE_SCREEN_QUERY);

  if (pageCount <= 1) return null;

  const previousButton = wide ? (
    <Action
      id="paginator-previous"
      variant="secondary"
      icon={ChevronLeft}
      ariaDisabled={busy}
      onClick={onPrevious}
    >
      {texts.previousPage}
    </Action>
  ) : (
    <IconButton
      id="paginator-previous"
      variant="secondary"
      icon={ChevronLeft}
      label={texts.previousPageLabel}
      ariaDisabled={busy}
      onClick={onPrevious}
    />
  );

  const nextButton = wide ? (
    <Action
      id="paginator-next"
      variant="secondary"
      icon={ChevronRight}
      iconPosition="end"
      ariaDisabled={busy}
      onClick={onNext}
    >
      {texts.nextPage}
    </Action>
  ) : (
    <IconButton
      id="paginator-next"
      variant="secondary"
      icon={ChevronRight}
      label={texts.nextPageLabel}
      ariaDisabled={busy}
      onClick={onNext}
    />
  );

  return (
    <div className="paginator">
      <div className="paginator__bar">
        <div className="paginator__previous">{page > 1 ? previousButton : null}</div>
        <p className="paginator__status" aria-live="polite" aria-atomic="true">
          {texts.pageStatus(groupThousands(page), groupThousands(pageCount))}
        </p>
        <div className="paginator__next">{page < pageCount ? nextButton : null}</div>
      </div>
    </div>
  );
};

export default Paginator;
