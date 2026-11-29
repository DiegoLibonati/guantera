import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useNavigate } from "react-router";

import type { JSX } from "react";
import type LogbookPdfServiceModule from "@/services/logbookPdfService";
import type { RouteState, ServiceRecord } from "@/types/app";
import type { DownloadStatus } from "@/types/states";

import Action from "@/components/Action/Action";
import ConfirmDialog from "@/components/ConfirmDialog/ConfirmDialog";
import ServiceRecordItem from "@/components/ServiceRecordItem/ServiceRecordItem";
import SessionBar from "@/components/SessionBar/SessionBar";

import { useArrivalNotice } from "@/hooks/useArrivalNotice";
import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { buildLogbookContent } from "@/helpers/buildLogbookContent";
import { formatDate } from "@/helpers/formatDate";
import { formatKm } from "@/helpers/formatKm";
import { getToday } from "@/helpers/getToday";
import { sortServiceRecords } from "@/helpers/sortServiceRecords";

import DownloadService from "@/services/downloadService";

import { texts } from "@/constants/texts";
import { PDF_PRELOAD_FALLBACK_MS } from "@/constants/vars";

import "@/pages/HomePage/HomePage.css";

const loadLogbookPdfService = (): Promise<typeof LogbookPdfServiceModule> =>
  import("@/services/logbookPdfService").then((module) => module.default);

const waitForPaint = (): Promise<void> =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      setTimeout(resolve, 0);
    });
  });

const HomePage = (): JSX.Element | null => {
  const { vehicle, deleteRecord, deleteVehicle, fetchLatest } = useGuanteraContext();
  const navigate = useNavigate();
  const { notice, clearNotice } = useArrivalNotice();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [status, setStatus] = useState<DownloadStatus>("idle");
  const buildingRef = useRef(false);
  const [recordToDelete, setRecordToDelete] = useState<ServiceRecord | null>(null);
  const [saveError, setSaveError] = useState(false);
  const [vehicleDialogOpen, setVehicleDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);
  const openerRef = useRef<HTMLButtonElement | null>(null);
  const pendingFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    const preload = (): void => {
      loadLogbookPdfService().catch(() => undefined);
    };
    if ("requestIdleCallback" in window) {
      const handle = window.requestIdleCallback(preload);
      return (): void => {
        window.cancelIdleCallback(handle);
      };
    }
    const timer = setTimeout(preload, PDF_PRELOAD_FALLBACK_MS);
    return (): void => {
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (recordToDelete !== null || vehicleDialogOpen || !pendingFocusRef.current) return;
    pendingFocusRef.current.focus();
    pendingFocusRef.current = null;
  }, [recordToDelete, vehicleDialogOpen]);

  const goToPlateWithNotice = (): void => {
    const state: RouteState = { notice: "vehicleDeletedElsewhere" };
    void navigate("/", { replace: true, state });
  };

  const focusOpenerAfterClose = (): void => {
    const opener = openerRef.current;
    pendingFocusRef.current = opener?.isConnected ? opener : headingRef.current;
  };

  const handleDownload = async (): Promise<void> => {
    if (buildingRef.current) return;
    clearNotice();
    buildingRef.current = true;
    flushSync(() => {
      setStatus("building");
    });
    try {
      const latest = await fetchLatest();
      if (!latest.ok) {
        setStatus(latest.reason === "network" ? "error" : "idle");
        if (latest.reason === "vehicleNotFound") goToPlateWithNotice();
        return;
      }
      if (latest.vehicle.records.length === 0) {
        setStatus("empty");
        return;
      }
      await waitForPaint();
      const LogbookPdfService = await loadLogbookPdfService();
      const content = buildLogbookContent(latest.vehicle, getToday());
      const bytes = await LogbookPdfService.renderLogbookPdf(content);
      DownloadService.downloadFile(bytes, content.fileName, "application/pdf");
      setStatus("idle");
    } catch {
      setStatus("error");
    } finally {
      buildingRef.current = false;
    }
  };

  const startDeleting = (): boolean => {
    if (deletingRef.current) return false;
    deletingRef.current = true;
    setDeleting(true);
    return true;
  };

  const stopDeleting = (): void => {
    deletingRef.current = false;
    setDeleting(false);
  };

  const handleDeleteRecordCancel = (): void => {
    focusOpenerAfterClose();
    setRecordToDelete(null);
  };

  const handleDeleteRecordConfirm = async (): Promise<void> => {
    if (!recordToDelete || !startDeleting()) return;
    clearNotice();
    const outcome = await deleteRecord(recordToDelete.id);
    stopDeleting();
    if (outcome.ok) {
      pendingFocusRef.current = headingRef.current;
      setSaveError(false);
    } else if (outcome.reason === "vehicleNotFound") {
      goToPlateWithNotice();
    } else {
      focusOpenerAfterClose();
      setSaveError(outcome.reason === "network");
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

  const handleDeleteVehicleConfirm = async (): Promise<void> => {
    if (!startDeleting()) return;
    clearNotice();
    const outcome = await deleteVehicle();
    stopDeleting();
    if (!outcome.ok && outcome.reason === "network") {
      focusOpenerAfterClose();
      setSaveError(true);
    }
    setVehicleDialogOpen(false);
  };

  const statusText = {
    idle: null,
    building: texts.building,
    empty: texts.emptyList,
    error: texts.downloadError,
  }[status];

  if (!vehicle) return null;

  return (
    <main className="home-page">
      <h1 ref={headingRef} tabIndex={-1} className="home-page__title">
        {vehicle.plate}
      </h1>
      <SessionBar />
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
      {vehicle.records.length > 0 ? (
        <ul className="home-page__list">
          {sortServiceRecords.sortServiceRecordsForList(vehicle.records).map((record) => (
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
        {saveError
          ? texts.saveError
          : notice === "serviceDeletedElsewhere"
            ? texts.serviceDeletedElsewhere
            : null}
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
        pending={deleting}
        onConfirm={() => {
          void handleDeleteRecordConfirm();
        }}
        onCancel={handleDeleteRecordCancel}
      />
      <ConfirmDialog
        id="delete-vehicle-dialog"
        open={vehicleDialogOpen}
        question={texts.deleteVehicleQuestion(vehicle.plate)}
        pending={deleting}
        onConfirm={() => {
          void handleDeleteVehicleConfirm();
        }}
        onCancel={handleDeleteVehicleCancel}
      />
    </main>
  );
};

export default HomePage;
