import { useId } from "react";

import type { JSX } from "react";
import type { AvatarProps } from "@/types/props";

import "@/components/Avatar/Avatar.css";

const Avatar = ({ size }: AvatarProps): JSX.Element => {
  const clipId = useId();

  return (
    <svg
      className={`avatar avatar--${size}`}
      viewBox="0 0 40 40"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="20" cy="20" r="20" />
        </clipPath>
      </defs>
      <circle className="avatar__circle" cx="20" cy="20" r="20" />
      <path
        className="avatar__silhouette"
        clipPath={`url(#${clipId})`}
        d="M20 8.5a7 7 0 1 1 0 14a7 7 0 1 1 0-14ZM5.5 40c0-8.5 6.5-14.5 14.5-14.5S34.5 31.5 34.5 40Z"
      />
    </svg>
  );
};

export default Avatar;
