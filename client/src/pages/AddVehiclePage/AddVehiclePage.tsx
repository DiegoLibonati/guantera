import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import AlertMessage from "@/components/AlertMessage/AlertMessage";
import TextField from "@/components/TextField/TextField";
import Window from "@/components/Window/Window";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useNoticeContext } from "@/hooks/useNoticeContext";
import { useRouter } from "@/hooks/useRouter";

import { createRequestId } from "@/helpers/createRequestId";
import { parsePlate } from "@/helpers/parsePlate";

import { texts } from "@/constants/texts";
import { MAX_VEHICLES } from "@/constants/vars";

import "@/pages/AddVehiclePage/AddVehiclePage.css";

const ADD_VEHICLE_OPENERS = ["add-vehicle", "empty-add-vehicle"] as const;

const AddVehiclePage = (): JSX.Element | null => {
  const { vehicleList, addVehicle } = useGuanteraContext();
  const { showToast, showAlert, clearAlert } = useNoticeContext();
  const { goBack } = useRouter();
  const navigate = useNavigate();
  const [full] = useState(() => vehicleList.vehicleCount >= MAX_VEHICLES);
  const [requestId] = useState(() => createRequestId());
  const [plate, setPlate] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [saveError, setSaveError] = useState(false);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const closedRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = (): void => {
    if (pendingRef.current) return;
    goBack("/vehicles");
  };

  const closeWithLimit = (): void => {
    if (closedRef.current) return;
    closedRef.current = true;
    showAlert("vehicleLimitReached", "/vehicles");
    goBack("/vehicles");
  };

  useEffect(() => {
    if (full) closeWithLimit();
  });

  const showFieldError = (text: string): void => {
    setError(text);
    inputRef.current?.focus();
  };

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pendingRef.current) return;
    clearAlert();
    setSaveError(false);
    const result = parsePlate(plate);
    if (!result.ok) {
      showFieldError(texts[result.error]);
      return;
    }
    setError(undefined);
    pendingRef.current = true;
    setPending(true);
    const outcome = await addVehicle(requestId, result.value);
    pendingRef.current = false;
    setPending(false);
    if (outcome.ok) {
      void navigate(`/vehicles/${outcome.vehicleId}`, { replace: true });
      showToast("vehicleAdded");
      return;
    }
    if (outcome.reason === "plateTaken") showFieldError(texts.plateTaken);
    else if (outcome.reason === "vehicleLimitReached") closeWithLimit();
    else if (outcome.reason !== "sessionClosed") setSaveError(true);
  };

  if (full) return null;

  return (
    <Window
      title={texts.addVehicle}
      initialFocusRef={inputRef}
      returnFocusIds={ADD_VEHICLE_OPENERS}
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
          id="add-vehicle-plate"
          label={texts.plateLabel}
          hint={texts.plateHint}
          value={plate}
          onChange={setPlate}
          error={error}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="off"
          inputRef={inputRef}
        />
        {saveError ? (
          <AlertMessage role="alert" className="window__alert" text={texts.saveError} />
        ) : null}
        <div className="window__actions">
          <Action
            id="add-vehicle-save"
            variant="primary"
            type="submit"
            pending={pending}
            pendingLabel={texts.saving}
          >
            {texts.save}
          </Action>
          <Action
            id="add-vehicle-cancel"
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

export default AddVehiclePage;
