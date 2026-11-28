import { useEffect, useRef, useState } from "react";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import TextField from "@/components/TextField/TextField";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";

import { parsePlate } from "@/helpers/parsePlate";

import { texts } from "@/constants/texts";

import "@/pages/PlatePage/PlatePage.css";

const PlatePage = (): JSX.Element => {
  const { registerPlate } = useGuanteraContext();
  const [plate, setPlate] = useState("");
  const [error, setError] = useState<string | undefined>(undefined);
  const [storageError, setStorageError] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>): void => {
    event.preventDefault();
    setStorageError(false);
    const result = parsePlate(plate);
    if (!result.ok) {
      setError(texts[result.error]);
      inputRef.current?.focus();
      return;
    }
    setError(undefined);
    const outcome = registerPlate(result.value);
    if (!outcome.ok && outcome.reason === "storage") setStorageError(true);
  };

  return (
    <main className="plate-page">
      <h1 ref={headingRef} tabIndex={-1} className="plate-page__title">
        {texts.plateTitle}
      </h1>
      <form noValidate className="plate-page__form" onSubmit={handleSubmit}>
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
          <Action id="plate-save" type="submit">
            {texts.save}
          </Action>
        </div>
        <div role="alert" className="plate-page__alert">
          {storageError ? texts.storageError : null}
        </div>
      </form>
    </main>
  );
};

export default PlatePage;
