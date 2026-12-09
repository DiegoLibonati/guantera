import { FileQuestionMark, WifiOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import type { JSX } from "react";
import type {
  ServiceRecord,
  ServiceRecordFormErrors,
  ServiceRecordFormField,
  ServiceRecordFormValues,
} from "@/types/app";
import type { ServiceRecordFormPageProps } from "@/types/props";

import Action from "@/components/Action/Action";
import AlertMessage from "@/components/AlertMessage/AlertMessage";
import DateField from "@/components/DateField/DateField";
import StateCard from "@/components/StateCard/StateCard";
import TextField from "@/components/TextField/TextField";
import Window from "@/components/Window/Window";
import WorkDoneField from "@/components/WorkDoneField/WorkDoneField";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useNoticeContext } from "@/hooks/useNoticeContext";
import { useRouter } from "@/hooks/useRouter";

import { createRequestId } from "@/helpers/createRequestId";
import { formatCost } from "@/helpers/formatCost";
import { formatDate } from "@/helpers/formatDate";
import { getToday } from "@/helpers/getToday";
import { groupThousands } from "@/helpers/groupThousands";
import { parseRouteId } from "@/helpers/parseRouteId";
import { validateServiceRecordForm } from "@/helpers/validateServiceRecordForm";

import { texts } from "@/constants/texts";

import "@/pages/ServiceRecordFormPage/ServiceRecordFormPage.css";

const FIELD_ORDER: readonly ServiceRecordFormField[] = ["date", "km", "workDone", "cost"];

const NEW_RECORD_OPENERS = ["add-record", "empty-add-record"] as const;

const toFormValues = (record: ServiceRecord): ServiceRecordFormValues => ({
  date: formatDate(record.date),
  km: groupThousands(record.km),
  workDone: record.workDone,
  cost: record.costCents === null ? "" : formatCost(record.costCents),
});

const newFormValues = (): ServiceRecordFormValues => ({
  date: formatDate(getToday()),
  km: "",
  workDone: "",
  cost: "",
});

type RecordLoad =
  | { status: "new" }
  | { status: "loading" }
  | { status: "ready"; record: ServiceRecord }
  | { status: "notFound" }
  | { status: "error"; retrying: boolean };

const ServiceRecordFormPage = ({ mode }: ServiceRecordFormPageProps): JSX.Element | null => {
  const { vehicle, addRecord, updateRecord, getRecord } = useGuanteraContext();
  const { showToast, showAlert, clearAlert } = useNoticeContext();
  const { id, vehicleId } = useParams();
  const vehiclePath = `/vehicles/${vehicleId ?? ""}`;
  const { goBack } = useRouter();
  const navigate = useNavigate();
  const recordId = mode === "edit" ? parseRouteId(id) : null;
  const [load, setLoad] = useState<RecordLoad>(() => {
    if (mode === "new") return { status: "new" };
    if (recordId === null) return { status: "notFound" };
    const found = vehicle?.records.find((item) => item.id === recordId);
    return found ? { status: "ready", record: found } : { status: "loading" };
  });
  const record = load.status === "ready" ? load.record : undefined;
  const [requestId] = useState(() => createRequestId());
  const [values, setValues] = useState<ServiceRecordFormValues>(() =>
    record ? toFormValues(record) : newFormValues()
  );
  const [attempt, setAttempt] = useState(0);
  const [errors, setErrors] = useState<ServiceRecordFormErrors>({});
  const [saveError, setSaveError] = useState(false);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const dateRef = useRef<HTMLInputElement>(null);
  const kmRef = useRef<HTMLInputElement>(null);
  const workDoneRef = useRef<HTMLTextAreaElement>(null);
  const costRef = useRef<HTMLInputElement>(null);
  const notFoundRef = useRef<HTMLAnchorElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const fetching = load.status === "loading" || (load.status === "error" && load.retrying);

  useEffect(() => {
    if (recordId === null || !fetching) return;
    let active = true;
    void getRecord(recordId).then((result) => {
      if (!active) return;
      if (result.ok) {
        setValues(toFormValues(result.record));
        setLoad({ status: "ready", record: result.record });
      } else if (result.reason === "serviceNotFound") {
        setLoad({ status: "notFound" });
      } else if (result.reason === "vehicleNotFound") {
        showAlert("vehicleDeletedElsewhere", "/vehicles");
        void navigate("/vehicles", { replace: true });
      } else if (result.reason === "network") {
        setLoad({ status: "error", retrying: false });
      }
    });
    return (): void => {
      active = false;
    };
  }, [recordId, fetching, attempt, getRecord, showAlert, navigate]);

  const fieldRefs: Record<ServiceRecordFormField, React.RefObject<HTMLElement | null>> = {
    date: dateRef,
    km: kmRef,
    workDone: workDoneRef,
    cost: costRef,
  };

  const close = (): void => {
    if (pendingRef.current) return;
    goBack(vehiclePath);
  };

  const setField =
    (field: ServiceRecordFormField) =>
    (value: string): void => {
      setValues((current) => ({ ...current, [field]: value }));
    };

  const errorText = (field: ServiceRecordFormField): string | undefined => {
    const key = errors[field];
    return key ? texts[key] : undefined;
  };

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pendingRef.current) return;
    clearAlert();
    setSaveError(false);
    const result = validateServiceRecordForm(values, getToday());
    if (!result.ok) {
      setErrors(result.errors);
      const firstField = FIELD_ORDER.find((field) => result.errors[field] !== undefined);
      if (firstField) fieldRefs[firstField].current?.focus();
      return;
    }
    setErrors({});
    pendingRef.current = true;
    setPending(true);
    const outcome = record
      ? await updateRecord(record.id, result.value)
      : await addRecord(requestId, result.value);
    pendingRef.current = false;
    setPending(false);
    if (outcome.ok) {
      close();
      showToast(record ? "recordUpdated" : "recordSaved");
      return;
    }
    if (outcome.reason === "vehicleNotFound") {
      showAlert("vehicleDeletedElsewhere", "/vehicles");
      void navigate("/vehicles", { replace: true });
    } else if (outcome.reason === "serviceNotFound") {
      showAlert("serviceDeletedElsewhere", vehiclePath);
      close();
    } else if (outcome.reason === "network") setSaveError(true);
  };

  const title = mode === "edit" ? texts.formTitleEdit : texts.formTitleNew;
  const returnFocusIds = mode === "edit" ? [`service-record-${id ?? ""}-edit`] : NEW_RECORD_OPENERS;

  if (load.status === "loading") return null;

  if (load.status === "error") {
    return (
      <Window
        title={title}
        initialFocusRef={retryRef}
        returnFocusIds={returnFocusIds}
        onClose={close}
        pending={false}
      >
        <StateCard
          icon={WifiOff}
          title={texts.loadErrorTitle}
          text={texts.loadErrorText}
          action={
            <Action
              id="record-retry"
              variant="secondary"
              buttonRef={retryRef}
              pending={load.retrying}
              pendingLabel={texts.loading}
              onClick={() => {
                setLoad({ status: "error", retrying: true });
                setAttempt((current) => current + 1);
              }}
            >
              {texts.retry}
            </Action>
          }
        />
      </Window>
    );
  }

  if (load.status === "notFound") {
    return (
      <Window
        title={title}
        initialFocusRef={notFoundRef}
        returnFocusIds={returnFocusIds}
        onClose={close}
        pending={false}
      >
        <StateCard
          icon={FileQuestionMark}
          title={texts.notFound}
          text={texts.notFoundText}
          action={
            <Link ref={notFoundRef} to="/vehicles" className="action action--primary">
              {texts.goToMyVehicles}
            </Link>
          }
        />
      </Window>
    );
  }

  return (
    <Window
      title={title}
      initialFocusRef={dateRef}
      returnFocusIds={returnFocusIds}
      onClose={close}
      pending={pending}
    >
      <form
        noValidate
        className="window__form service-record-form-page__form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <div className="service-record-form-page__row">
          <DateField
            id="service-record-date"
            value={values.date}
            onChange={setField("date")}
            error={errorText("date")}
            inputRef={dateRef}
          />
          <TextField
            id="service-record-km"
            label={texts.kmLabel}
            inputMode="numeric"
            suffix={texts.kmSuffix}
            value={values.km}
            onChange={setField("km")}
            error={errorText("km")}
            inputRef={kmRef}
          />
        </div>
        <WorkDoneField
          id="service-record-work-done"
          value={values.workDone}
          onChange={setField("workDone")}
          error={errorText("workDone")}
          textareaRef={workDoneRef}
        />
        <TextField
          id="service-record-cost"
          label={texts.costLabel}
          inputMode="decimal"
          prefix={texts.costPrefix}
          value={values.cost}
          onChange={setField("cost")}
          error={errorText("cost")}
          inputRef={costRef}
        />
        {saveError ? (
          <AlertMessage role="alert" className="window__alert" text={texts.saveError} />
        ) : null}
        <div className="window__actions">
          <Action
            id="service-record-save"
            variant="primary"
            type="submit"
            pending={pending}
            pendingLabel={texts.saving}
          >
            {texts.save}
          </Action>
          <Action
            id="service-record-cancel"
            variant="secondary"
            ariaDisabled={pending}
            onClick={close}
          >
            {texts.cancel}
          </Action>
        </div>
      </form>
    </Window>
  );
};

export default ServiceRecordFormPage;
