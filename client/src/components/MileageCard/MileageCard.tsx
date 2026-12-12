import { Pencil } from "lucide-react";

import type { JSX } from "react";
import type { MileageCardProps } from "@/types/props";

import Action from "@/components/Action/Action";

import { formatDate } from "@/helpers/formatDate";
import { formatKm } from "@/helpers/formatKm";

import { texts } from "@/constants/texts";

import "@/components/MileageCard/MileageCard.css";

const MileageCard = ({ mileage, onUpdate }: MileageCardProps): JSX.Element => (
  <div className="mileage-card">
    <dl className="mileage-card__data">
      <dt className="mileage-card__label">{texts.currentMileageLabel}</dt>
      {mileage ? (
        <>
          <dd className="mileage-card__value">{formatKm(mileage.km)}</dd>
          <dd className="mileage-card__date">{texts.mileageUpdatedOn(formatDate(mileage.date))}</dd>
        </>
      ) : (
        <dd className="mileage-card__empty">{texts.mileageNotSet}</dd>
      )}
    </dl>
    <Action id="update-mileage" variant="text" icon={Pencil} onClick={onUpdate}>
      {texts.updateMileage}
    </Action>
  </div>
);

export default MileageCard;
