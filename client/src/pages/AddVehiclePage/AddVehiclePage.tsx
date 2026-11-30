import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";

import type { JSX } from "react";
import type { RouteState } from "@/types/app";

import Action from "@/components/Action/Action";
import TextField from "@/components/TextField/TextField";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { createRequestId } from "@/helpers/createRequestId";
import { parsePlate } from "@/helpers/parsePlate";

import { texts } from "@/constants/texts";
import { MAX_VEHICLES } from "@/constants/vars";

import "@/pages/AddVehiclePage/AddVehiclePage.css";

type AddAlert = "saveError" | "vehicleLimitReached";

const LIMIT_REACHED: RouteState = { notice: "vehicleLimitReached" };

const AddVehiclePage = (): JSX.Element | null => {
  const { vehicles, addVehicle } = useGuanteraContext();
  const navigate = useNavigate();
  const [full] = useState(() => vehicles.length >= MAX_VEHICLES);
  const [requestId] = useState(() => createRequestId());
  const [plate, setPlate] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [alert, setAlert] = useState<AddAlert | null>(null);
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (full) {
      void navigate("/", { replace: true, state: LIMIT_REACHED });
      return;
    }
    headingRef.current?.focus();
  }, [full, navigate]);

  const showFieldError = (text: string): void => {
    setError(text);
    inputRef.current?.focus();
  };

  const handleSubmit = async (event: React.SyntheticEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (pendingRef.current) return;
    setAlert(null);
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
      void navigate(`/vehiculos/${outcome.vehicleId}`, { replace: true });
      return;
    }
    if (outcome.reason === "plateTaken") showFieldError(texts.plateTaken);
    else if (outcome.reason === "vehicleLimitReached") setAlert("vehicleLimitReached");
    else if (outcome.reason !== "sessionClosed") setAlert("saveError");
  };

  if (full) return null;

  return (
    <main className="add-vehicle-page">
      <h1 ref={headingRef} tabIndex={-1} className="add-vehicle-page__title">
        {texts.addVehicle}
      </h1>
      <form
        noValidate
        className="add-vehicle-page__form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <TextField
          id="add-vehicle-plate"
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
        <div className="add-vehicle-page__actions">
          <Action id="add-vehicle-save" type="submit" pending={pending} pendingLabel={texts.saving}>
            {texts.save}
          </Action>
          <Action
            id="add-vehicle-cancel"
            onClick={() => {
              void navigate("/");
            }}
          >
            {texts.cancel}
          </Action>
        </div>
        <div role="alert" className="add-vehicle-page__alert">
          {alert ? texts[alert] : null}
        </div>
      </form>
    </main>
  );
};

export default AddVehiclePage;
