import { Link } from "react-router";

import type { JSX } from "react";
import type { VehicleScreenSkeletonProps } from "@/types/props";

import Plate from "@/components/Plate/Plate";
import SkeletonList from "@/components/SkeletonList/SkeletonList";

import { texts } from "@/constants/texts";

import "@/components/VehicleScreenSkeleton/VehicleScreenSkeleton.css";

const VehicleScreenSkeleton = ({ plate }: VehicleScreenSkeletonProps): JSX.Element => (
  <main className="screen vehicle-screen-skeleton">
    <div className="vehicle-screen-skeleton__top">
      <Link to="/" className="action action--text vehicle-screen-skeleton__back">
        <span aria-hidden="true">{texts.backArrow}</span>
        {texts.backToMyVehicles}
      </Link>
      {plate === null ? (
        <span className="vehicle-screen-skeleton__plate" aria-hidden="true" />
      ) : (
        <Plate plate={plate} size="lg" />
      )}
    </div>
    <SkeletonList variant="service" />
  </main>
);

export default VehicleScreenSkeleton;
