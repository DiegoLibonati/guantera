import { useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import AlertMessage from "@/components/AlertMessage/AlertMessage";
import TextField from "@/components/TextField/TextField";
import Window from "@/components/Window/Window";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useNoticeContext } from "@/hooks/useNoticeContext";
import { useRouter } from "@/hooks/useRouter";

import { getToday } from "@/helpers/getToday";
import { groupThousands } from "@/helpers/groupThousands";
import { parseKm } from "@/helpers/parseKm";

import { texts } from "@/constants/texts";

import "@/pages/UpdateMileagePage/UpdateMileagePage.css";

const UPDATE_MILEAGE_OPENERS = ["update-mileage"] as const;

const UpdateMileagePage = (): JSX.Element => {
  const { vehicle, updateMileage } = useGuanteraContext();
  const { showToast, showAlert, clearAlert } = useNoticeContext();
  const { goBack } = useRouter();
  const navigate = useNavigate();
  const { vehicleId } = useParams();
  const vehiclePath = `/vehicles/${vehicleId ?? ""}`;
  const [km, setKm] = useState(() =>
    vehicle?.currentMileage ? groupThousands(vehicle.currentMileage.km) : ""
  );
  const [error, setError] = useState<string | undefined>(undefined);
  const [saveError, setSaveError] = useState(false);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = (): void => {
    if (pendingRef.current) return;
    goBack(vehiclePath);
  };

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pendingRef.current) return;
    clearAlert();
    setSaveError(false);
    const result = parseKm(km);
    if (!result.ok) {
      setError(texts[result.error]);
      inputRef.current?.focus();
      return;
    }
    setError(undefined);
    pendingRef.current = true;
    setPending(true);
    const outcome = await updateMileage(result.value, getToday());
    pendingRef.current = false;
    setPending(false);
    if (outcome.ok) {
      close();
      showToast("mileageUpdated");
    } else if (outcome.reason === "vehicleNotFound") {
      showAlert("vehicleDeletedElsewhere", "/vehicles");
      void navigate("/vehicles", { replace: true });
    } else if (outcome.reason === "network") setSaveError(true);
  };

  return (
    <Window
      title={texts.updateMileage}
      initialFocusRef={inputRef}
      returnFocusIds={UPDATE_MILEAGE_OPENERS}
      onClose={close}
      pending={pending}
    >
      <form
        noValidate
        className="window__form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <TextField
          id="update-mileage-km"
          label={texts.currentMileageLabel}
          hint={texts.mileageHint}
          value={km}
          onChange={setKm}
          error={error}
          suffix={texts.kmSuffix}
          inputMode="numeric"
          autoComplete="off"
          inputRef={inputRef}
        />
        {saveError ? (
          <AlertMessage role="alert" className="window__alert" text={texts.saveError} />
        ) : null}
        <div className="window__actions">
          <Action
            id="update-mileage-save"
            variant="primary"
            type="submit"
            pending={pending}
            pendingLabel={texts.saving}
          >
            {texts.save}
          </Action>
          <Action
            id="update-mileage-cancel"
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

export default UpdateMileagePage;
