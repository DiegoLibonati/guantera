import { CircleAlert } from "lucide-react";

import type { JSX } from "react";
import type { FieldHintProps } from "@/types/props";

import Icon from "@/components/Icon/Icon";

import "@/components/FieldHint/FieldHint.css";

const FieldHint = ({ id, text, error, live }: FieldHintProps): JSX.Element => {
  const showsError = error && text !== undefined && text !== "";

  return (
    <p
      id={id}
      aria-live={live === true ? "polite" : undefined}
      className={showsError ? "field-hint field-hint--error" : "field-hint"}
    >
      {showsError ? <Icon icon={CircleAlert} size="error" /> : null}
      {text}
    </p>
  );
};

export default FieldHint;
