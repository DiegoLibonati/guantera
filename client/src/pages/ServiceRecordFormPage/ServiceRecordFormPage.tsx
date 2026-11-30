import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";

import type { JSX } from "react";
import type {
  ServiceRecord,
  ServiceRecordFormErrors,
  ServiceRecordFormField,
  ServiceRecordFormValues,
} from "@/types/app";
import type { RouteState } from "@/types/app";
import type { ServiceRecordFormPageProps } from "@/types/props";

import Action from "@/components/Action/Action";
import TextField from "@/components/TextField/TextField";
import WorkDoneField from "@/components/WorkDoneField/WorkDoneField";

import NotFoundPage from "@/pages/NotFoundPage/NotFoundPage";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useRouter } from "@/hooks/useRouter";

import { createRequestId } from "@/helpers/createRequestId";
import { formatCost } from "@/helpers/formatCost";
import { formatDate } from "@/helpers/formatDate";
import { getToday } from "@/helpers/getToday";
import { groupThousands } from "@/helpers/groupThousands";
import { validateServiceRecordForm } from "@/helpers/validateServiceRecordForm";

import { texts } from "@/constants/texts";

import "@/pages/ServiceRecordFormPage/ServiceRecordFormPage.css";

const FIELD_ORDER: readonly ServiceRecordFormField[] = ["date", "km", "workDone", "cost"];

const EMPTY_VALUES: ServiceRecordFormValues = { date: "", km: "", workDone: "", cost: "" };

const toFormValues = (record: ServiceRecord): ServiceRecordFormValues => ({
  date: formatDate(record.date),
  km: groupThousands(record.km),
  workDone: record.workDone,
  cost: record.costCents === null ? "" : formatCost(record.costCents),
});

const ServiceRecordFormPage = ({ mode }: ServiceRecordFormPageProps): JSX.Element => {
  const { vehicle, addRecord, updateRecord } = useGuanteraContext();
  const { id, vehicleId } = useParams();
  const vehiclePath = `/vehiculos/${vehicleId ?? ""}`;
  const { goBack } = useRouter();
  const navigate = useNavigate();
  const [record] = useState(() =>
    mode === "edit" ? vehicle?.records.find((item) => item.id === Number(id)) : undefined
  );
  const [requestId] = useState(() => createRequestId());
  const [values, setValues] = useState<ServiceRecordFormValues>(() =>
    record ? toFormValues(record) : EMPTY_VALUES
  );
  const [errors, setErrors] = useState<ServiceRecordFormErrors>({});
  const [saveError, setSaveError] = useState(false);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const kmRef = useRef<HTMLInputElement>(null);
  const workDoneRef = useRef<HTMLTextAreaElement>(null);
  const costRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const fieldRefs: Record<ServiceRecordFormField, React.RefObject<HTMLElement | null>> = {
    date: dateRef,
    km: kmRef,
    workDone: workDoneRef,
    cost: costRef,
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
      goBack(vehiclePath);
      return;
    }
    if (outcome.reason === "vehicleNotFound") {
      const state: RouteState = { notice: "vehicleDeletedElsewhere" };
      void navigate("/", { replace: true, state });
    } else if (outcome.reason === "serviceNotFound") {
      const state: RouteState = { notice: "serviceDeletedElsewhere" };
      void navigate(vehiclePath, { replace: true, state });
    } else if (outcome.reason === "network") setSaveError(true);
  };

  if (mode === "edit" && !record) return <NotFoundPage />;

  return (
    <main className="service-record-form-page">
      <h1 ref={headingRef} tabIndex={-1} className="service-record-form-page__title">
        {mode === "edit" ? texts.formTitleEdit : texts.formTitleNew}
      </h1>
      <form
        noValidate
        className="service-record-form-page__form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <TextField
          id="service-record-date"
          label={texts.dateLabel}
          hint={texts.dateHint}
          value={values.date}
          onChange={setField("date")}
          error={errorText("date")}
          inputRef={dateRef}
        />
        <TextField
          id="service-record-km"
          label={texts.kmLabel}
          inputMode="numeric"
          value={values.km}
          onChange={setField("km")}
          error={errorText("km")}
          inputRef={kmRef}
        />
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
          value={values.cost}
          onChange={setField("cost")}
          error={errorText("cost")}
          inputRef={costRef}
        />
        <div className="service-record-form-page__actions">
          <Action
            id="service-record-save"
            type="submit"
            pending={pending}
            pendingLabel={texts.saving}
          >
            {texts.save}
          </Action>
          <Action
            id="service-record-cancel"
            onClick={() => {
              goBack(vehiclePath);
            }}
          >
            {texts.cancel}
          </Action>
        </div>
        <div role="alert" className="service-record-form-page__alert">
          {saveError ? texts.saveError : null}
        </div>
      </form>
    </main>
  );
};

export default ServiceRecordFormPage;
