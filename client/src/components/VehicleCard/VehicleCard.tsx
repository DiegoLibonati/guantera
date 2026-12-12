import { ChevronRight } from "lucide-react";
import { Link } from "react-router";

import type { JSX } from "react";
import type { VehicleCardProps } from "@/types/props";

import Icon from "@/components/Icon/Icon";
import Plate from "@/components/Plate/Plate";

import { formatKm } from "@/helpers/formatKm";
import { formatLastRecord } from "@/helpers/formatLastRecord";
import { formatRecordCount } from "@/helpers/formatRecordCount";

import { texts } from "@/constants/texts";

import "@/components/VehicleCard/VehicleCard.css";

const VehicleCard = ({ vehicle }: VehicleCardProps): JSX.Element => (
  <li className="vehicle-card">
    <Link to={`/vehicles/${vehicle.id}`} className="vehicle-card__link">
      <span className="vehicle-card__data">
        <Plate plate={vehicle.plate} size="md" />
        {vehicle.currentMileage ? (
          <span className="vehicle-card__mileage">
            <span className="visually-hidden">{`${texts.mileageSpokenPrefix} `}</span>
            {formatKm(vehicle.currentMileage.km)}
          </span>
        ) : null}
        <span className="vehicle-card__count">{formatRecordCount(vehicle.recordCount)}</span>
        {vehicle.lastRecord ? (
          <span className="vehicle-card__last">{formatLastRecord(vehicle.lastRecord)}</span>
        ) : null}
      </span>
      <Icon icon={ChevronRight} size="control" className="vehicle-card__arrow" />
    </Link>
  </li>
);

export default VehicleCard;
