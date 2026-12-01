import type { JSX } from "react";
import type { ServiceRecordItemProps } from "@/types/props";

import Action from "@/components/Action/Action";

import { formatCost } from "@/helpers/formatCost";
import { formatDate } from "@/helpers/formatDate";
import { formatKm } from "@/helpers/formatKm";

import { texts } from "@/constants/texts";

import "@/components/ServiceRecordItem/ServiceRecordItem.css";

const ServiceRecordItem = ({ record, onEdit, onDelete }: ServiceRecordItemProps): JSX.Element => {
  const describedBy = `service-record-${record.id}-date service-record-${record.id}-km`;

  return (
    <li className="service-record-item">
      <dl className="service-record-item__data">
        <div className="service-record-item__row service-record-item__row--date">
          <dt className="visually-hidden">{texts.fieldDate}</dt>
          <dd id={`service-record-${record.id}-date`} className="service-record-item__date">
            {formatDate(record.date)}
          </dd>
        </div>
        <div className="service-record-item__row service-record-item__row--cost">
          <dt className="visually-hidden">{texts.fieldCost}</dt>
          <dd className="service-record-item__cost">{formatCost(record.costCents)}</dd>
        </div>
        <div className="service-record-item__row service-record-item__row--km">
          <dt className="visually-hidden">{texts.fieldKm}</dt>
          <dd id={`service-record-${record.id}-km`} className="service-record-item__km">
            {formatKm(record.km)}
          </dd>
        </div>
        <div className="service-record-item__row service-record-item__row--work-done">
          <dt className="visually-hidden">{texts.fieldWorkDone}</dt>
          <dd className="service-record-item__work-done">{record.workDone}</dd>
        </div>
      </dl>
      <div className="service-record-item__actions">
        <Action
          id={`service-record-${record.id}-edit`}
          variant="text"
          ariaDescribedBy={describedBy}
          onClick={onEdit}
        >
          {texts.edit}
        </Action>
        <Action
          id={`service-record-${record.id}-delete`}
          variant="dangerText"
          ariaDescribedBy={describedBy}
          onClick={(event) => {
            onDelete(event.currentTarget);
          }}
        >
          {texts.delete}
        </Action>
      </div>
    </li>
  );
};

export default ServiceRecordItem;
