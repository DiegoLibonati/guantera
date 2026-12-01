import type { JSX } from "react";
import type { PlateProps } from "@/types/props";

import "@/components/Plate/Plate.css";

const Plate = ({ plate, size }: PlateProps): JSX.Element => (
  <span className={`plate plate--${size}`}>{plate}</span>
);

export default Plate;
