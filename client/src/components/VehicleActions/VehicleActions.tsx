import { FileDown, Gauge, Plus } from "lucide-react";

import type { JSX, ReactNode } from "react";
import type { VehicleActionsProps } from "@/types/props";

import Action from "@/components/Action/Action";
import VehicleMenu from "@/components/VehicleMenu/VehicleMenu";

import { useMediaQuery } from "@/hooks/useMediaQuery";

import { texts } from "@/constants/texts";
import { DESKTOP_QUERY, WIDE_SCREEN_QUERY } from "@/constants/vars";

import "@/components/VehicleActions/VehicleActions.css";

const shortLabel = (short: string, full: string): ReactNode => (
  <>
    <span aria-hidden="true">{short}</span>
    <span className="visually-hidden">{full}</span>
  </>
);

const VehicleActions = ({
  plate,
  hasRecords,
  downloading,
  onAddRecord,
  onUpdateMileage,
  onDownload,
  onEditPlate,
  onDeleteVehicle,
}: VehicleActionsProps): JSX.Element => {
  const desktop = useMediaQuery(DESKTOP_QUERY);
  const wide = useMediaQuery(WIDE_SCREEN_QUERY);
  const short = hasRecords && !wide;

  const addRecord = (
    <Action key="add-record" id="add-record" variant="primary" icon={Plus} onClick={onAddRecord}>
      {texts.addRecord}
    </Action>
  );

  const updateMileage = (
    <Action
      key="update-mileage"
      id="update-mileage"
      variant="secondary"
      icon={Gauge}
      onClick={onUpdateMileage}
    >
      {short ? shortLabel(texts.updateMileageShort, texts.updateMileage) : texts.updateMileage}
    </Action>
  );

  const downloadLogbook = (
    <Action
      key="download-logbook"
      id="download-logbook"
      variant="secondary"
      icon={FileDown}
      pending={downloading}
      pendingLabel={short ? shortLabel(texts.buildingShort, texts.building) : texts.building}
      onClick={onDownload}
    >
      {short
        ? shortLabel(texts.downloadLogbookShort, texts.downloadLogbook)
        : texts.downloadLogbook}
    </Action>
  );

  const menu = (
    <VehicleMenu
      key="menu"
      plate={plate}
      onEditPlate={onEditPlate}
      onDeleteVehicle={onDeleteVehicle}
    />
  );

  if (!hasRecords) {
    return (
      <div className="vehicle-actions">
        <div className="vehicle-actions__row">
          {updateMileage}
          {menu}
        </div>
      </div>
    );
  }

  return (
    <div className="vehicle-actions">
      <div className="vehicle-actions__row">
        {addRecord}
        {desktop ? [updateMileage, downloadLogbook] : null}
        {menu}
      </div>
      {desktop ? null : (
        <div className="vehicle-actions__pair">
          {updateMileage}
          {downloadLogbook}
        </div>
      )}
    </div>
  );
};

export default VehicleActions;
