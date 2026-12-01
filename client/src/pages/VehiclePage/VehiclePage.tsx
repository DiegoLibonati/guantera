import { ArrowDown, Plus, SearchX, Wrench } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Link, Outlet, useLocation, useNavigate, useOutlet } from "react-router";

import type { JSX } from "react";
import type LogbookPdfServiceModule from "@/services/logbookPdfService";
import type { ServiceRecord } from "@/types/app";
import type { DownloadStatus } from "@/types/states";

import Action from "@/components/Action/Action";
import ConfirmDialog from "@/components/ConfirmDialog/ConfirmDialog";
import Plate from "@/components/Plate/Plate";
import ScreenAlert from "@/components/ScreenAlert/ScreenAlert";
import ServiceRecordFilters from "@/components/ServiceRecordFilters/ServiceRecordFilters";
import ServiceRecordItem from "@/components/ServiceRecordItem/ServiceRecordItem";
import StateCard from "@/components/StateCard/StateCard";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useNoticeContext } from "@/hooks/useNoticeContext";

import { buildLogbookContent } from "@/helpers/buildLogbookContent";
import { filterServiceRecords } from "@/helpers/filterServiceRecords";
import { formatDate } from "@/helpers/formatDate";
import { formatDeleteVehicleText } from "@/helpers/formatDeleteVehicleText";
import { formatKm } from "@/helpers/formatKm";
import { formatLastRecord } from "@/helpers/formatLastRecord";
import { formatRecordCount } from "@/helpers/formatRecordCount";
import { getToday } from "@/helpers/getToday";
import { sortServiceRecords } from "@/helpers/sortServiceRecords";

import DownloadService from "@/services/downloadService";

import { texts } from "@/constants/texts";
import { PDF_PRELOAD_FALLBACK_MS } from "@/constants/vars";

import "@/pages/VehiclePage/VehiclePage.css";

const loadLogbookPdfService = (): Promise<typeof LogbookPdfServiceModule> =>
  import("@/services/logbookPdfService").then((module) => module.default);

const waitForPaint = (): Promise<void> =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      setTimeout(resolve, 0);
    });
  });

const VehiclePage = (): JSX.Element | null => {
  const { vehicle, deleteRecord, deleteVehicle, fetchLatest } = useGuanteraContext();
  const { showToast, showAlert, clearAlert } = useNoticeContext();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const outlet = useOutlet();
  const [openedWithWindow] = useState(outlet !== null);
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
  const searchRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [year, setYear] = useState("");
  const records = vehicle?.records;
  const sortedRecords = useMemo(
    () => sortServiceRecords.sortServiceRecordsForList(records ?? []),
    [records]
  );
  const searchTexts = useMemo(
    () =>
      new Map(
        (records ?? []).map((record) => [
          record.id,
          filterServiceRecords.normalizeSearchText(record.workDone),
        ])
      ),
    [records]
  );

  useEffect(() => {
    if (!openedWithWindow) headingRef.current?.focus();
  }, [openedWithWindow]);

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

  const goToMyVehiclesDeletedElsewhere = (): void => {
    showAlert("vehicleDeletedElsewhere", "/");
    void navigate("/", { replace: true });
  };

  const focusOpenerAfterClose = (): void => {
    const opener = openerRef.current;
    pendingFocusRef.current = opener?.isConnected ? opener : headingRef.current;
  };

  const handleDownload = async (): Promise<void> => {
    if (buildingRef.current) return;
    clearAlert();
    buildingRef.current = true;
    flushSync(() => {
      setStatus("building");
    });
    try {
      const latest = await fetchLatest();
      if (!latest.ok) {
        setStatus(latest.reason === "network" ? "error" : "idle");
        if (latest.reason === "vehicleNotFound") goToMyVehiclesDeletedElsewhere();
        return;
      }
      if (latest.vehicle.records.length === 0) {
        setStatus("idle");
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

  const handleDeleteRecordConfirm = async (release: () => Promise<void>): Promise<void> => {
    if (!recordToDelete || !startDeleting()) return;
    clearAlert();
    const outcome = await deleteRecord(recordToDelete.id);
    await release();
    stopDeleting();
    if (outcome.ok) {
      pendingFocusRef.current = headingRef.current;
      setSaveError(false);
      showToast("recordDeleted");
    } else if (outcome.reason === "vehicleNotFound") {
      goToMyVehiclesDeletedElsewhere();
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

  const handleDeleteVehicleConfirm = async (release: () => Promise<void>): Promise<void> => {
    if (!startDeleting()) return;
    clearAlert();
    const outcome = await deleteVehicle();
    await release();
    stopDeleting();
    if (outcome.ok) {
      void navigate("/", { replace: true });
      showToast("vehicleDeleted");
      return;
    }
    if (outcome.reason === "vehicleNotFound") {
      goToMyVehiclesDeletedElsewhere();
      return;
    }
    if (outcome.reason === "network") {
      focusOpenerAfterClose();
      setSaveError(true);
    }
    setVehicleDialogOpen(false);
  };

  if (!vehicle) return null;

  const vehiclePath = `/vehiculos/${vehicle.id}`;
  const hasRecords = vehicle.records.length > 0;
  const lastRecord = sortedRecords[0];
  const years = filterServiceRecords.getRecordYears(vehicle.records);
  const activeYear = years.includes(year) ? year : "";
  if (activeYear !== year) setYear(activeYear);
  const terms = filterServiceRecords.toSearchTerms(query);
  const filtering = terms.length > 0 || activeYear !== "";
  const shownRecords = filterServiceRecords.filterRecords(
    sortedRecords,
    terms,
    activeYear,
    searchTexts
  );

  const clearFilters = (): void => {
    setQuery("");
    setYear("");
    searchRef.current?.focus();
  };

  const openAddRecord = (): void => {
    clearAlert();
    void navigate(`${vehiclePath}/services/nuevo`);
  };

  return (
    <main className="screen vehicle-page">
      <div className="vehicle-page__top">
        <Link to="/" className="action action--text vehicle-page__back">
          <span aria-hidden="true">{texts.backArrow}</span>
          {texts.backToMyVehicles}
        </Link>
        <div className="vehicle-page__heading">
          <h1 ref={headingRef} tabIndex={-1} className="vehicle-page__title">
            <Plate plate={vehicle.plate} size="lg" />
          </h1>
          <p className="vehicle-page__count">{formatRecordCount(vehicle.records.length)}</p>
          {lastRecord ? <p className="vehicle-page__last">{formatLastRecord(lastRecord)}</p> : null}
        </div>
      </div>
      {hasRecords ? (
        <div className="vehicle-page__actions">
          <Action id="add-record" variant="primary" icon={Plus} onClick={openAddRecord}>
            {texts.addRecord}
          </Action>
          <Action
            id="download-logbook"
            variant="secondary"
            icon={ArrowDown}
            pending={status === "building"}
            pendingLabel={texts.building}
            onClick={() => {
              void handleDownload();
            }}
          >
            {texts.downloadLogbook}
          </Action>
        </div>
      ) : null}
      {hasRecords && status === "error" ? (
        <p role="alert" className="vehicle-page__alert">
          {texts.downloadError}
        </p>
      ) : null}
      {hasRecords ? (
        <ServiceRecordFilters
          query={query}
          onQueryChange={setQuery}
          year={activeYear}
          years={years}
          onYearChange={setYear}
          filtering={filtering}
          shown={shownRecords.length}
          total={vehicle.records.length}
          onClear={clearFilters}
          searchRef={searchRef}
        />
      ) : null}
      <ScreenAlert />
      {saveError ? (
        <p role="alert" className="vehicle-page__alert">
          {texts.saveError}
        </p>
      ) : null}
      {hasRecords && shownRecords.length > 0 ? (
        <ul className="vehicle-page__list">
          {shownRecords.map((record) => (
            <ServiceRecordItem
              key={record.id}
              record={record}
              onEdit={() => {
                clearAlert();
                void navigate(`${vehiclePath}/services/${record.id}/editar`);
              }}
              onDelete={(opener) => {
                openerRef.current = opener;
                setRecordToDelete(record);
              }}
            />
          ))}
        </ul>
      ) : null}
      {hasRecords && shownRecords.length === 0 ? (
        <StateCard
          icon={SearchX}
          title={texts.noResults}
          text={texts.noResultsText}
          action={
            <Action id="no-results-clear-filters" variant="secondary" onClick={clearFilters}>
              {texts.clearFilters}
            </Action>
          }
        />
      ) : null}
      {hasRecords ? null : (
        <StateCard
          icon={Wrench}
          title={texts.emptyList}
          text={texts.emptyListText}
          action={
            <Action id="empty-add-record" variant="primary" icon={Plus} onClick={openAddRecord}>
              {texts.addRecord}
            </Action>
          }
        />
      )}
      <div className="vehicle-page__footer">
        <Action
          id="edit-plate"
          variant="text"
          onClick={() => {
            clearAlert();
            void navigate(`${vehiclePath}/patente/corregir`);
          }}
        >
          {texts.editPlate}
        </Action>
        <Action id="delete-vehicle" variant="dangerText" onClick={openVehicleDialog}>
          {texts.deleteVehicle}
        </Action>
      </div>
      <Outlet key={pathname} />
      <ConfirmDialog
        id="delete-record-dialog"
        open={recordToDelete !== null}
        title={texts.deleteRecordTitle}
        text={
          recordToDelete
            ? texts.deleteRecordText(formatDate(recordToDelete.date), formatKm(recordToDelete.km))
            : ""
        }
        confirmLabel={texts.delete}
        pending={deleting}
        onConfirm={(release) => {
          void handleDeleteRecordConfirm(release);
        }}
        onCancel={handleDeleteRecordCancel}
      />
      <ConfirmDialog
        id="delete-vehicle-dialog"
        open={vehicleDialogOpen}
        title={texts.deleteVehicleTitle(vehicle.plate)}
        text={formatDeleteVehicleText(vehicle.records.length)}
        confirmLabel={texts.deleteVehicle}
        pending={deleting}
        onConfirm={(release) => {
          void handleDeleteVehicleConfirm(release);
        }}
        onCancel={handleDeleteVehicleCancel}
      />
    </main>
  );
};

export default VehiclePage;
