import { Pencil, Trash2 } from "lucide-react";

import type { JSX } from "react";
import type { ServiceRecordItemProps } from "@/types/props";

import IconButton from "@/components/IconButton/IconButton";

import { formatCost } from "@/helpers/formatCost";
import { formatDate } from "@/helpers/formatDate";
import { formatKm } from "@/helpers/formatKm";

import { texts } from "@/constants/texts";

import "@/components/ServiceRecordItem/ServiceRecordItem.css";

const ServiceRecordItem = ({ record, onEdit, onDelete }: ServiceRecordItemProps): JSX.Element => {
  const date = formatDate(record.date);
  const km = formatKm(record.km);

  return (
    <li className="service-record-item">
      <dl className="service-record-item__data">
        <div className="service-record-item__row service-record-item__row--date">
          <dt className="visually-hidden">{texts.fieldDate}</dt>
          <dd className="service-record-item__date">{date}</dd>
        </div>
        <div className="service-record-item__row service-record-item__row--cost">
          <dt className="visually-hidden">{texts.fieldCost}</dt>
          <dd className="service-record-item__cost">{formatCost(record.costCents)}</dd>
        </div>
        <div className="service-record-item__row service-record-item__row--km">
          <dt className="visually-hidden">{texts.fieldKm}</dt>
          <dd className="service-record-item__km">{km}</dd>
        </div>
        <div className="service-record-item__row service-record-item__row--work-done">
          <dt className="visually-hidden">{texts.fieldWorkDone}</dt>
          <dd className="service-record-item__work-done">{record.workDone}</dd>
        </div>
      </dl>
      <div className="service-record-item__actions">
        <IconButton
          id={`service-record-${record.id}-edit`}
          icon={Pencil}
          label={texts.editRecordLabel(date, km)}
          variant="text"
          onClick={onEdit}
        />
        <IconButton
          id={`service-record-${record.id}-delete`}
          icon={Trash2}
          label={texts.deleteRecordLabel(date, km)}
          variant="dangerText"
          onClick={(event) => {
            onDelete(event.currentTarget);
          }}
        />
      </div>
    </li>
  );
};

export default ServiceRecordItem;
