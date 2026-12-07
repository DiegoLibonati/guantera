import type { JSX } from "react";
import type { IconProps } from "@/types/props";

import { ICON_SIZES, ICON_STROKE_WIDTH, ICON_VIEWBOX_SIZE } from "@/constants/vars";

import "@/components/Icon/Icon.css";

const Icon = ({ icon: Glyph, size, className }: IconProps): JSX.Element => (
  <Glyph
    aria-hidden="true"
    size={ICON_SIZES[size]}
    strokeWidth={(ICON_STROKE_WIDTH * ICON_VIEWBOX_SIZE) / ICON_SIZES[size]}
    className={["icon", `icon--${size}`, className].filter(Boolean).join(" ")}
  />
);

export default Icon;
