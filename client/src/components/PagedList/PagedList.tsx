import { useRef } from "react";

import type { JSX } from "react";
import type { PagedListProps } from "@/types/props";

import Paginator from "@/components/Paginator/Paginator";

import "@/components/PagedList/PagedList.css";

const PagedList = ({
  page,
  pageCount,
  busy,
  onPageChange,
  contentRef,
  children,
}: PagedListProps): JSX.Element => {
  const ownRef = useRef<HTMLDivElement>(null);
  const ref = contentRef ?? ownRef;

  const goTo = (target: number): void => {
    if (busy) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    ref.current?.focus({ preventScroll: true });
    onPageChange(target);
  };

  return (
    <div className="paged-list">
      <div ref={ref} className="paged-list__content" tabIndex={-1} aria-busy={busy || undefined}>
        {children}
      </div>
      <Paginator
        page={page}
        pageCount={pageCount}
        busy={busy}
        onPrevious={() => {
          goTo(page - 1);
        }}
        onNext={() => {
          goTo(page + 1);
        }}
      />
    </div>
  );
};

export default PagedList;
