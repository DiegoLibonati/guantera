import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useNavigate } from "react-router";

import type { JSX } from "react";
import type { ServiceRecord } from "@/types/app";
import type { DownloadStatus } from "@/types/states";

import Action from "@/components/Action/Action";
import ConfirmDialog from "@/components/ConfirmDialog/ConfirmDialog";
import ServiceRecordItem from "@/components/ServiceRecordItem/ServiceRecordItem";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { buildLogbookContent } from "@/helpers/buildLogbookContent";
import { formatDate } from "@/helpers/formatDate";
import { formatKm } from "@/helpers/formatKm";
import { getToday } from "@/helpers/getToday";
import { sortServiceRecords } from "@/helpers/sortServiceRecords";

import DownloadService from "@/services/downloadService";
import LogbookPdfService from "@/services/logbookPdfService";
import StorageService from "@/services/storageService";

import { texts } from "@/constants/texts";

import "@/pages/HomePage/HomePage.css";

const HomePage = (): JSX.Element | null => {
  const { data, deleteRecord, deleteVehicle } = useGuanteraContext();
  const navigate = useNavigate();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState<DownloadStatus>("idle");
  const buildingRef = useRef(false);
  const [recordToDelete, setRecordToDelete] = useState<ServiceRecord | null>(null);
  const [storageError, setStorageError] = useState(false);
  const [vehicleDialogOpen, setVehicleDialogOpen] = useState(false);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const pendingFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    if (recordToDelete !== null || vehicleDialogOpen || !pendingFocusRef.current) return;
    pendingFocusRef.current.focus();
    pendingFocusRef.current = null;
  }, [recordToDelete, vehicleDialogOpen]);

  const focusOpenerAfterClose = (): void => {
    const opener = openerRef.current;
    pendingFocusRef.current = opener?.isConnected ? opener : headingRef.current;
  };

  const handleDownload = async (): Promise<void> => {
    if (buildingRef.current) return;
    const latest = StorageService.readStoredData();
    if (!latest || latest.records.length === 0) {
      setStatus("empty");
      return;
    }
    buildingRef.current = true;
    flushSync(() => {
      setStatus("building");
    });
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        setTimeout(resolve, 0);
      });
    });
    try {
      const content = buildLogbookContent(latest, getToday());
      const bytes = await LogbookPdfService.renderLogbookPdf(content);
      DownloadService.downloadFile(bytes, content.fileName, "application/pdf");
    } finally {
      buildingRef.current = false;
      setStatus("idle");
    }
  };

  const handleDeleteRecordCancel = (): void => {
    focusOpenerAfterClose();
    setRecordToDelete(null);
  };

  const handleDeleteRecordConfirm = (): void => {
    if (!recordToDelete) return;
    const outcome = deleteRecord(recordToDelete.id);
    if (outcome.ok) {
      pendingFocusRef.current = headingRef.current;
      setStorageError(false);
    } else {
      focusOpenerAfterClose();
      setStorageError(outcome.reason === "storage");
    }
    setRecordToDelete(null);
  };

  const openVehicleDialog = (event: React.MouseEvent<HTMLButtonElement>): void => {
    openerRef.current = event.currentTarget;
    setVehicleDialogOpen(true);
  };

  const handleDeleteVehicleCancel = (): void => {
    focusOpenerAfterClose();
    setVehicleDialogOpen(false);
  };

  const handleDeleteVehicleConfirm = (): void => {
    const outcome = deleteVehicle();
    if (!outcome.ok && outcome.reason === "storage") {
      focusOpenerAfterClose();
      setStorageError(true);
    }
    setVehicleDialogOpen(false);
  };

  const statusText = {
    idle: null,
    building: texts.building,
    empty: texts.emptyList,
  }[status];

  if (!data) return null;

  return (
    <main className="home-page">
      <h1 ref={headingRef} tabIndex={-1} className="home-page__title">
        {data.plate}
      </h1>
      <p className="home-page__notice">{texts.storageNotice}</p>
      <div className="home-page__actions">
        <Action
          id="add-record"
          onClick={() => {
            void navigate("/services/nuevo");
          }}
        >
          {texts.addRecord}
        </Action>
        <Action
          id="download-logbook"
          ariaDisabled={status === "building"}
          onClick={() => {
            void handleDownload();
          }}
        >
          {texts.downloadLogbook}
        </Action>
        <Action
          id="edit-plate"
          onClick={() => {
            void navigate("/patente/corregir");
          }}
        >
          {texts.editPlate}
        </Action>
        <Action id="delete-vehicle" onClick={openVehicleDialog}>
          {texts.deleteVehicle}
        </Action>
      </div>
      <p role="status" id="download-status" className="home-page__status">
        {statusText}
      </p>
      {data.records.length > 0 ? (
        <ul className="home-page__list">
          {sortServiceRecords.sortServiceRecordsForList(data.records).map((record) => (
            <ServiceRecordItem
              key={record.id}
              record={record}
              onEdit={() => {
                void navigate(`/services/${record.id}/editar`);
              }}
              onDelete={(opener) => {
                openerRef.current = opener;
                setRecordToDelete(record);
              }}
            />
          ))}
        </ul>
      ) : (
        <p className="home-page__empty">{texts.emptyList}</p>
      )}
      <div role="alert" className="home-page__alert">
        {storageError ? texts.storageError : null}
      </div>
      <ConfirmDialog
        id="delete-record-dialog"
        open={recordToDelete !== null}
        question={
          recordToDelete
            ? texts.deleteRecordQuestion(
                formatDate(recordToDelete.date),
                formatKm(recordToDelete.km)
              )
            : ""
        }
        onConfirm={handleDeleteRecordConfirm}
        onCancel={handleDeleteRecordCancel}
      />
      <ConfirmDialog
        id="delete-vehicle-dialog"
        open={vehicleDialogOpen}
        question={texts.deleteVehicleQuestion(data.plate)}
        onConfirm={handleDeleteVehicleConfirm}
        onCancel={handleDeleteVehicleCancel}
      />
    </main>
  );
};

export default HomePage;
