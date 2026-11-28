import { useEffect, useRef, useState } from "react";

import type { JSX } from "react";

import Action from "@/components/Action/Action";
import TextField from "@/components/TextField/TextField";

import { useGuanteraContext } from "@/hooks/useGuanteraContext";
import { useRouter } from "@/hooks/useRouter";

import { parsePlate } from "@/helpers/parsePlate";

import { texts } from "@/constants/texts";

import "@/pages/EditPlatePage/EditPlatePage.css";

const EditPlatePage = (): JSX.Element => {
  const { data, updatePlate } = useGuanteraContext();
  const { goBack, goHome } = useRouter();
  const [plate, setPlate] = useState(() => data?.plate ?? "");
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
    const outcome = updatePlate(result.value);
    if (outcome.ok) goBack();
    else if (outcome.reason === "notFound") goHome();
    else setStorageError(true);
  };

  return (
    <main className="edit-plate-page">
      <h1 ref={headingRef} tabIndex={-1} className="edit-plate-page__title">
        {texts.editPlate}
      </h1>
      <form noValidate className="edit-plate-page__form" onSubmit={handleSubmit}>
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
          <Action id="edit-plate-save" type="submit">
            {texts.save}
          </Action>
          <Action id="edit-plate-cancel" onClick={goBack}>
            {texts.cancel}
          </Action>
        </div>
        <div role="alert" className="edit-plate-page__alert">
          {storageError ? texts.storageError : null}
        </div>
      </form>
    </main>
  );
};

export default EditPlatePage;
