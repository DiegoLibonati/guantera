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

import { parsePlate } from "@/helpers/parsePlate";

import { texts } from "@/constants/texts";

import "@/pages/EditPlatePage/EditPlatePage.css";

const EDIT_PLATE_OPENERS = ["vehicle-menu-button"] as const;

const EditPlatePage = (): JSX.Element => {
  const { vehicle, updatePlate } = useGuanteraContext();
  const { showToast, showAlert, clearAlert } = useNoticeContext();
  const { goBack } = useRouter();
  const navigate = useNavigate();
  const { vehicleId } = useParams();
  const vehiclePath = `/vehicles/${vehicleId ?? ""}`;
  const [plate, setPlate] = useState(() => vehicle?.plate ?? "");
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
    const result = parsePlate(plate);
    if (!result.ok) {
      setError(texts[result.error]);
      inputRef.current?.focus();
      return;
    }
    setError(undefined);
    pendingRef.current = true;
    setPending(true);
    const outcome = await updatePlate(result.value);
    pendingRef.current = false;
    setPending(false);
    if (outcome.ok) {
      close();
      showToast("plateUpdated");
    } else if (outcome.reason === "plateTaken") {
      setError(texts.plateTaken);
      inputRef.current?.focus();
    } else if (outcome.reason === "vehicleNotFound") {
      showAlert("vehicleDeletedElsewhere", "/vehicles");
      void navigate("/vehicles", { replace: true });
    } else if (outcome.reason === "network") setSaveError(true);
  };

  return (
    <Window
      title={texts.editPlate}
      initialFocusRef={inputRef}
      returnFocusIds={EDIT_PLATE_OPENERS}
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
          id="edit-plate-plate"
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
            id="edit-plate-save"
            variant="primary"
            type="submit"
            pending={pending}
            pendingLabel={texts.saving}
          >
            {texts.save}
          </Action>
          <Action id="edit-plate-cancel" variant="secondary" ariaDisabled={pending} onClick={close}>
            {texts.cancel}
          </Action>
        </div>
      </form>
    </Window>
  );
};

export default EditPlatePage;
