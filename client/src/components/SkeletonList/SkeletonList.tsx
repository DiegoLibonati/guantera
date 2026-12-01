import type { JSX } from "react";
import type { SkeletonListProps } from "@/types/props";

import { texts } from "@/constants/texts";

import "@/components/SkeletonList/SkeletonList.css";

const CARDS = [0, 1, 2] as const;

const SkeletonList = ({ variant }: SkeletonListProps): JSX.Element => (
  <div role="status" className={`skeleton-list skeleton-list--${variant}`}>
    <span className="visually-hidden">{texts.loading}</span>
    <ul aria-hidden="true" className="skeleton-list__cards">
      {CARDS.map((card) => (
        <li key={card} className="skeleton-list__card">
          <span className="skeleton-list__bar skeleton-list__bar--title" />
          <span className="skeleton-list__bar" />
          <span className="skeleton-list__bar skeleton-list__bar--short" />
        </li>
      ))}
    </ul>
  </div>
);

export default SkeletonList;
