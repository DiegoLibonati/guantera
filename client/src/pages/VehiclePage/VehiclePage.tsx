import { FileDown, Pencil, Plus, SearchX, Trash2, WifiOff, Wrench, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Outlet, useLocation, useNavigate, useOutlet } from "react-router";

import type { JSX } from "react";
import type LogbookPdfServiceModule from "@/services/logbookPdfService";
import type { ListView, ServiceRecord } from "@/types/app";
import type { OpenResult } from "@/types/contexts";
import type { DownloadStatus } from "@/types/states";

import Action from "@/components/Action/Action";
import AlertMessage from "@/components/AlertMessage/AlertMessage";
import BackLink from "@/components/BackLink/BackLink";
import ConfirmDialog from "@/components/ConfirmDialog/ConfirmDialog";
import MileageCard from "@/components/MileageCard/MileageCard";
import PagedList from "@/components/PagedList/PagedList";
import Plate from "@/components/Plate/Plate";
import ScreenAlert from "@/components/ScreenAlert/ScreenAlert";
import ServiceRecordFilters from "@/components/ServiceRecordFilters/ServiceRecordFilters";
import ServiceRecordItem from "@/components/ServiceRecordItem/ServiceRecordItem";
import SkeletonList from "@/components/SkeletonList/SkeletonList";
import StateCard from "@/components/StateCard/StateCard";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useListAddress } from "@/hooks/useListAddress";
import { useNoticeContext } from "@/hooks/useNoticeContext";

import { buildLogbookContent } from "@/helpers/buildLogbookContent";
import { formatDate } from "@/helpers/formatDate";
import { formatDeleteVehicleText } from "@/helpers/formatDeleteVehicleText";
import { formatKm } from "@/helpers/formatKm";
import { formatLastRecord } from "@/helpers/formatLastRecord";
import { formatRecordCount } from "@/helpers/formatRecordCount";
import { getToday } from "@/helpers/getToday";
import { searchTerms } from "@/helpers/searchTerms";

import DownloadService from "@/services/downloadService";

import { texts } from "@/constants/texts";
import { PDF_PRELOAD_FALLBACK_MS, SEARCH_DEBOUNCE_MS } from "@/constants/vars";

import "@/pages/VehiclePage/VehiclePage.css";

const loadLogbookPdfService = (): Promise<typeof LogbookPdfServiceModule> =>
  import("@/services/logbookPdfService").then((module) => module.default);

const waitForPaint = (): Promise<void> =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => {
      setTimeout(resolve, 0);
    });
  });

const toYear = (value: string): number | null => (value === "" ? null : Number(value));

const toYearValue = (year: number | null | undefined): string =>
  year === null || year === undefined ? "" : String(year);

const toWords = (query: string): string => searchTerms.toSearchTerms(query).join(" ");

const VehiclePage = (): JSX.Element | null => {
  const {
    vehicle,
    recordsQuery,
    recordsStatus,
    retryRecords,
    changeRecordsPage,
    searchRecords,
    showRecords,
    deleteRecord,
    deleteVehicle,
    fetchLatest,
  } = useGuanteraContext();
  const { showToast, showAlert, clearAlert } = useNoticeContext();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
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
  const contentRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState(recordsQuery);
  const [year, setYear] = useState(toYearValue(vehicle?.year));
  const [shownPage, setShownPage] = useState(vehicle);
  const pauseRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchedWordsRef = useRef(toWords(recordsQuery));

  if (vehicle !== shownPage) {
    setShownPage(vehicle);
    setYear(toYearValue(vehicle?.year));
  }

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

  useEffect(
    () => (): void => {
      if (pauseRef.current !== null) clearTimeout(pauseRef.current);
    },
    []
  );

  useEffect(() => {
    if (recordToDelete !== null || vehicleDialogOpen || !pendingFocusRef.current) return;
    pendingFocusRef.current.focus();
    pendingFocusRef.current = null;
  }, [recordToDelete, vehicleDialogOpen]);

  const goToMyVehiclesDeletedElsewhere = (): void => {
    showAlert("vehicleDeletedElsewhere", "/vehicles");
    void navigate("/vehicles", { replace: true });
  };

  const followRecords = (request: Promise<OpenResult>): void => {
    void request.then((result) => {
      if (!result.ok && result.reason === "vehicleNotFound") goToMyVehiclesDeletedElsewhere();
    });
  };

  const cancelPause = (): void => {
    if (pauseRef.current === null) return;
    clearTimeout(pauseRef.current);
    pauseRef.current = null;
  };

  const searching = toWords(recordsQuery) !== "";

  const shownView = useMemo<ListView | null>(
    () => (vehicle ? { page: searching ? 1 : vehicle.page, year: vehicle.year } : null),
    [vehicle, searching]
  );

  const handleAddressChange = (view: ListView): void => {
    cancelPause();
    clearAlert();
    setQuery("");
    setYear(toYearValue(view.year));
    searchedWordsRef.current = "";
    followRecords(showRecords({ page: view.page, query: "", year: view.year }));
  };

  const { ask } = useListAddress({
    path: `/vehicles/${String(vehicle?.id ?? "")}`,
    shown: shownView,
    onAddressChange: handleAddressChange,
  });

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
      void navigate("/vehicles", { replace: true });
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

  const vehiclePath = `/vehicles/${vehicle.id}`;
  const hasRecords = vehicle.recordCount > 0;
  const filtering = searchTerms.toSearchTerms(recordsQuery).length > 0 || vehicle.year !== null;

  const runSearch = (text: string, chosenYear: number | null): void => {
    searchedWordsRef.current = toWords(text);
    ask({ page: 1, year: chosenYear });
    followRecords(searchRecords(text, chosenYear));
  };

  const handleQueryChange = (value: string): void => {
    setQuery(value);
    cancelPause();
    const chosenYear = toYear(year);
    pauseRef.current = setTimeout(() => {
      pauseRef.current = null;
      if (toWords(value) !== searchedWordsRef.current) runSearch(value, chosenYear);
    }, SEARCH_DEBOUNCE_MS);
  };

  const handleYearChange = (value: string): void => {
    cancelPause();
    setYear(value);
    runSearch(query, toYear(value));
  };

  const clearFilters = (): void => {
    cancelPause();
    setQuery("");
    setYear("");
    runSearch("", null);
    searchRef.current?.focus();
  };

  const handlePageChange = (page: number): void => {
    clearAlert();
    ask({ page: searching ? 1 : page, year: vehicle.year });
    followRecords(changeRecordsPage(page));
  };

  const handleRetry = (): void => {
    clearAlert();
    contentRef.current?.focus();
    followRecords(retryRecords());
  };

  const openAddRecord = (): void => {
    clearAlert();
    void navigate(`${vehiclePath}/services/new${search}`);
  };

  return (
    <main className="screen vehicle-page">
      <div className="vehicle-page__top">
        <BackLink />
        <div className="vehicle-page__heading">
          <h1 ref={headingRef} tabIndex={-1} className="vehicle-page__title">
            <Plate plate={vehicle.plate} size="lg" />
          </h1>
          <p className="vehicle-page__count">{formatRecordCount(vehicle.recordCount)}</p>
          {vehicle.lastRecord ? (
            <p className="vehicle-page__last">{formatLastRecord(vehicle.lastRecord)}</p>
          ) : null}
        </div>
      </div>
      <MileageCard
        mileage={vehicle.currentMileage}
        onUpdate={() => {
          clearAlert();
          void navigate(`${vehiclePath}/mileage${search}`);
        }}
      />
      {hasRecords ? (
        <div className="vehicle-page__actions">
          <Action id="add-record" variant="primary" icon={Plus} onClick={openAddRecord}>
            {texts.addRecord}
          </Action>
          <Action
            id="download-logbook"
            variant="secondary"
            icon={FileDown}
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
        <AlertMessage role="alert" className="vehicle-page__alert" text={texts.downloadError} />
      ) : null}
      {hasRecords ? (
        <ServiceRecordFilters
          query={query}
          onQueryChange={handleQueryChange}
          year={year}
          years={vehicle.years}
          onYearChange={handleYearChange}
          filtering={filtering}
          shown={vehicle.matchCount}
          total={vehicle.recordCount}
          onClear={clearFilters}
          searchRef={searchRef}
        />
      ) : null}
      <ScreenAlert />
      {saveError ? (
        <AlertMessage role="alert" className="vehicle-page__alert" text={texts.saveError} />
      ) : null}
      <PagedList
        page={vehicle.page}
        pageCount={vehicle.pageCount}
        busy={recordsStatus === "loading"}
        onPageChange={handlePageChange}
        contentRef={contentRef}
      >
        {recordsStatus === "loading" ? <SkeletonList variant="service" /> : null}
        {recordsStatus === "error" ? (
          <StateCard
            icon={WifiOff}
            title={texts.loadErrorTitle}
            text={texts.loadErrorText}
            action={
              <Action id="records-retry" variant="secondary" onClick={handleRetry}>
                {texts.retry}
              </Action>
            }
          />
        ) : null}
        {recordsStatus === "ready" && !hasRecords ? (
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
        ) : null}
        {recordsStatus === "ready" && hasRecords && filtering && vehicle.matchCount === 0 ? (
          <StateCard
            icon={SearchX}
            title={texts.noResults}
            text={texts.noResultsText}
            action={
              <Action
                id="no-results-clear-filters"
                variant="secondary"
                icon={X}
                onClick={clearFilters}
              >
                {texts.clearFilters}
              </Action>
            }
          />
        ) : null}
        {recordsStatus === "ready" && vehicle.records.length > 0 ? (
          <ul className="vehicle-page__list">
            {vehicle.records.map((record) => (
              <ServiceRecordItem
                key={record.id}
                record={record}
                onEdit={() => {
                  clearAlert();
                  void navigate(`${vehiclePath}/services/${record.id}/edit${search}`);
                }}
                onDelete={(opener) => {
                  openerRef.current = opener;
                  setRecordToDelete(record);
                }}
              />
            ))}
          </ul>
        ) : null}
      </PagedList>
      <div className="vehicle-page__footer">
        <Action
          id="edit-plate"
          variant="text"
          icon={Pencil}
          onClick={() => {
            clearAlert();
            void navigate(`${vehiclePath}/edit${search}`);
          }}
        >
          {texts.editPlate}
        </Action>
        <Action id="delete-vehicle" variant="dangerText" icon={Trash2} onClick={openVehicleDialog}>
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
        text={formatDeleteVehicleText(vehicle.recordCount)}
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
