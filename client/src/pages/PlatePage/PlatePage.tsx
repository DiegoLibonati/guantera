import { useEffect, useRef, useState } from "react";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import SessionBar from "@/components/SessionBar/SessionBar";
import TextField from "@/components/TextField/TextField";

import { useArrivalNotice } from "@/hooks/useArrivalNotice";
import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { parsePlate } from "@/helpers/parsePlate";

import { texts } from "@/constants/texts";

import "@/pages/PlatePage/PlatePage.css";

const PlatePage = (): JSX.Element => {
  const { registerPlate } = useGuanteraContext();
  const { notice, clearNotice } = useArrivalNotice();
  const [plate, setPlate] = useState("");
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
    clearNotice();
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
    const outcome = await registerPlate(result.value);
    pendingRef.current = false;
    setPending(false);
    if (!outcome.ok && outcome.reason === "network") setSaveError(true);
  };

  return (
    <main className="plate-page">
      <h1 ref={headingRef} tabIndex={-1} className="plate-page__title">
        {texts.plateTitle}
      </h1>
      {notice === "vehicleDeletedElsewhere" ? (
        <p role="alert" className="plate-page__alert">
          {texts.vehicleDeletedElsewhere}
        </p>
      ) : null}
      <SessionBar />
      <form
        noValidate
        className="plate-page__form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
      >
        <TextField
          id="plate"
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
        <div className="plate-page__actions">
          <Action id="plate-save" type="submit" pending={pending} pendingLabel={texts.saving}>
            {texts.save}
          </Action>
        </div>
        <div role="alert" className="plate-page__alert">
          {saveError ? texts.saveError : null}
        </div>
      </form>
    </main>
  );
};

export default PlatePage;
