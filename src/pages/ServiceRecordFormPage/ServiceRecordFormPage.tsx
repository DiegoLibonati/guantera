import { useEffect, useRef, useState } from "react";
import { Navigate, useParams } from "react-router";

import type { JSX } from "react";
import type {
  ServiceRecord,
  ServiceRecordFormErrors,
  ServiceRecordFormField,
  ServiceRecordFormValues,
} from "@/types/app";
import type { ServiceRecordFormPageProps } from "@/types/props";

import Action from "@/components/Action/Action";
import TextField from "@/components/TextField/TextField";
import WorkDoneField from "@/components/WorkDoneField/WorkDoneField";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useRouter } from "@/hooks/useRouter";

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
  const { data, addRecord, updateRecord } = useGuanteraContext();
  const { id } = useParams();
  const { goBack, goHome } = useRouter();
  const record = mode === "edit" ? data?.records.find((item) => item.id === Number(id)) : undefined;
  const [values, setValues] = useState<ServiceRecordFormValues>(() =>
    record ? toFormValues(record) : EMPTY_VALUES
  );
  const [errors, setErrors] = useState<ServiceRecordFormErrors>({});
  const [storageError, setStorageError] = useState(false);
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

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setStorageError(false);
    const result = validateServiceRecordForm(values, getToday());
    if (!result.ok) {
      setErrors(result.errors);
      const firstField = FIELD_ORDER.find((field) => result.errors[field] !== undefined);
      if (firstField) fieldRefs[firstField].current?.focus();
      return;
    }
    setErrors({});
    const outcome = record ? updateRecord(record.id, result.value) : addRecord(result.value);
    if (outcome.ok) goBack();
    else if (outcome.reason === "notFound") goHome();
    else setStorageError(true);
  };

  if (mode === "edit" && !record) return <Navigate to="/" replace />;

  return (
    <main className="service-record-form-page">
      <h1 ref={headingRef} tabIndex={-1} className="service-record-form-page__title">
        {mode === "edit" ? texts.formTitleEdit : texts.formTitleNew}
      </h1>
      <form noValidate className="service-record-form-page__form" onSubmit={handleSubmit}>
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
          <Action id="service-record-save" type="submit">
            {texts.save}
          </Action>
          <Action id="service-record-cancel" onClick={goBack}>
            {texts.cancel}
          </Action>
        </div>
        <div role="alert" className="service-record-form-page__alert">
          {storageError ? texts.storageError : null}
        </div>
      </form>
    </main>
  );
};

export default ServiceRecordFormPage;
