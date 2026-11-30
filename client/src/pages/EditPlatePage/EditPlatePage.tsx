import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router";

import type { JSX } from "react";
import type { RouteState } from "@/types/app";

import Action from "@/components/Action/Action";
import TextField from "@/components/TextField/TextField";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useRouter } from "@/hooks/useRouter";

import { parsePlate } from "@/helpers/parsePlate";

import { texts } from "@/constants/texts";

import "@/pages/EditPlatePage/EditPlatePage.css";

const EditPlatePage = (): JSX.Element => {
  const { vehicle, updatePlate } = useGuanteraContext();
  const { goBack } = useRouter();
  const navigate = useNavigate();
  const { vehicleId } = useParams();
  const vehiclePath = `/vehiculos/${vehicleId ?? ""}`;
  const [plate, setPlate] = useState(() => vehicle?.plate ?? "");
  const [error, setError] = useState<string | undefined>(undefined);
  const [saveError, setSaveError] = useState(false);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pendingRef.current) return;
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
    if (outcome.ok) goBack(vehiclePath);
    else if (outcome.reason === "plateTaken") {
      setError(texts.plateTaken);
      inputRef.current?.focus();
    } else if (outcome.reason === "vehicleNotFound") {
      const state: RouteState = { notice: "vehicleDeletedElsewhere" };
      void navigate("/", { replace: true, state });
    } else if (outcome.reason === "network") setSaveError(true);
  };

  return (
    <main className="edit-plate-page">
      <h1 ref={headingRef} tabIndex={-1} className="edit-plate-page__title">
        {texts.editPlate}
      </h1>
      <form
        noValidate
        className="edit-plate-page__form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <TextField
          id="edit-plate"
          label={texts.plateLabel}
          value={plate}
          onChange={setPlate}
          error={error}
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          autoComplete="off"
          inputRef={inputRef}
        />
        <div className="edit-plate-page__actions">
          <Action id="edit-plate-save" type="submit" pending={pending} pendingLabel={texts.saving}>
            {texts.save}
          </Action>
          <Action
            id="edit-plate-cancel"
            onClick={() => {
              goBack(vehiclePath);
            }}
          >
            {texts.cancel}
          </Action>
        </div>
        <div role="alert" className="edit-plate-page__alert">
          {saveError ? texts.saveError : null}
        </div>
      </form>
    </main>
  );
};

export default EditPlatePage;
