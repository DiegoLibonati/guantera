import { UserRound } from "lucide-react";

import type { JSX } from "react";
import type { AvatarProps } from "@/types/props";

import Icon from "@/components/Icon/Icon";

import "@/components/Avatar/Avatar.css";

const Avatar = ({ size }: AvatarProps): JSX.Element => (
  <span className={`avatar avatar--${size}`} aria-hidden="true">
    <Icon icon={UserRound} size={size === "header" ? "control" : "avatar"} />
  </span>
);

export default Avatar;
