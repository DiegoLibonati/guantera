import { CircleAlert } from "lucide-react";

import type { JSX } from "react";
import type { AlertMessageProps } from "@/types/props";

import Icon from "@/components/Icon/Icon";

import "@/components/AlertMessage/AlertMessage.css";

const AlertMessage = ({ text, role, className }: AlertMessageProps): JSX.Element => (
  <p role={role} className={["alert-message", className].filter(Boolean).join(" ")}>
    <Icon icon={CircleAlert} size="control" />
    <span>{text}</span>
  </p>
);

export default AlertMessage;
