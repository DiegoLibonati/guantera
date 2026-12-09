import { act, render, screen, waitFor } from "@testing-library/react";
import { useEffect, useState } from "react";
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from "react-router";

import type { JSX } from "react";
import type { Location, NavigateFunction } from "react-router";

import { useConfirmHistory } from "@/hooks/useConfirmHistory";

interface Harness {
  setOpen: (open: boolean) => void;
  release: () => Promise<void>;
  location: Location;
  navigate: NavigateFunction;
}

type Entry = string | { pathname: string; state: unknown };

const harness: { current: Harness | null } = { current: null };

const mockOnBack = jest.fn();

const released: string[] = [];

type WhenOpened = "close" | "closeAndRelease";

const current = (): Harness => {
  if (!harness.current) throw new Error("The probe is not mounted");
  return harness.current;
};

const Probe = ({
  initiallyOpen = false,
  whenOpened,
}: {
  initiallyOpen?: boolean;
  whenOpened?: WhenOpened | undefined;
}): JSX.Element => {
  const [open, setOpen] = useState(initiallyOpen);
  const location = useLocation();
  const navigate = useNavigate();
  const { release } = useConfirmHistory(open, () => {
    mockOnBack();
    setOpen(false);
  });
  useEffect(() => {
    if (!open || whenOpened === undefined) return;
    setOpen(false);
    if (whenOpened === "closeAndRelease") {
      void release().then(() => {
        released.push(current().location.key);
      });
    }
  }, [open, whenOpened, release]);
  useEffect(() => {
    harness.current = { setOpen, release, location, navigate };
  }, [release, location, navigate]);
  return <p>{open ? "abierta" : "cerrada"}</p>;
};

const HomeProbe = (): JSX.Element => {
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    harness.current = {
      setOpen: (): void => undefined,
      release: (): Promise<void> => Promise.resolve(),
      location,
      navigate,
    };
  }, [location, navigate]);
  return <p>Mis vehículos</p>;
};

const renderProbe = (
  entries: Entry[] = ["/vehicles", "/vehicles/42"],
  initiallyOpen = false,
  whenOpened?: WhenOpened
): void => {
  render(
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
      <Routes>
        <Route path="/vehicles" element={<HomeProbe />} />
        <Route
          path="/vehicles/42"
          element={<Probe initiallyOpen={initiallyOpen} whenOpened={whenOpened} />}
        />
      </Routes>
    </MemoryRouter>
  );
};

const openConfirm = async (): Promise<void> => {
  act(() => {
    current().setOpen(true);
  });
  await waitFor(() => {
    expect(current().location.state).toEqual({ confirm: true });
  });
};

const release = async (): Promise<string> => {
  const { release: releaseEntry } = current();
  let done: Promise<string> = Promise.resolve("never");
  act(() => {
    done = releaseEntry().then(() => current().location.key);
  });
  let key = "pending";
  await act(async () => {
    key = await done;
  });
  return key;
};

const goBack = async (): Promise<void> => {
  await act(async () => {
    await current().navigate(-1);
  });
};

describe("useConfirmHistory", () => {
  afterEach(() => {
    harness.current = null;
    released.length = 0;
  });

  it("should add an entry with the same path and { confirm: true } when it opens", async () => {
    renderProbe();
    const below = current().location.key;

    await openConfirm();

    expect(current().location.pathname).toBe("/vehicles/42");
    expect(current().location.key).not.toBe(below);
  });

  it("should add the entry and stay open when it mounts already open", async () => {
    renderProbe(["/vehicles", "/vehicles/42"], true);

    await waitFor(() => {
      expect(current().location.state).toEqual({ confirm: true });
    });

    expect(screen.getByText("abierta")).toBeInTheDocument();
    expect(mockOnBack).not.toHaveBeenCalled();
  });

  it("should tell once that Atrás closed it, without navigating again (CL28)", async () => {
    renderProbe();
    await openConfirm();

    await goBack();

    expect(mockOnBack).toHaveBeenCalledTimes(1);
    expect(current().location.pathname).toBe("/vehicles/42");
    expect(current().location.state).toBeNull();
    expect(screen.getByText("cerrada")).toBeInTheDocument();
  });

  it("should take the entry out with release and resolve once the entry below is back", async () => {
    renderProbe();
    const below = current().location.key;
    await openConfirm();

    const keyWhenResolved = await release();

    expect(keyWhenResolved).toBe(below);
    expect(current().location.pathname).toBe("/vehicles/42");
    expect(mockOnBack).not.toHaveBeenCalled();
  });

  it("should leave the history as before after release", async () => {
    renderProbe();
    await openConfirm();

    await release();
    await goBack();

    expect(screen.getByText("Mis vehículos")).toBeInTheDocument();
    expect(current().location.pathname).toBe("/vehicles");
  });

  it("should resolve release right away when Atrás already took the entry out", async () => {
    renderProbe();
    await openConfirm();
    await goBack();
    const key = current().location.key;

    const keyWhenResolved = await release();

    expect(keyWhenResolved).toBe(key);
    expect(current().location.key).toBe(key);
    expect(current().location.pathname).toBe("/vehicles/42");
  });

  it("should not open anything when it mounts closed over an entry with { confirm: true }", async () => {
    renderProbe(["/vehicles", { pathname: "/vehicles/42", state: { confirm: true } }]);

    expect(screen.getByText("cerrada")).toBeInTheDocument();
    await goBack();

    expect(current().location.pathname).toBe("/vehicles");
    expect(mockOnBack).not.toHaveBeenCalled();
  });

  it("should take the entry out when it arrives after closing, without telling onBack (R11)", async () => {
    renderProbe(["/vehicles", "/vehicles/42"], false, "close");
    const below = current().location.key;

    act(() => {
      current().setOpen(true);
    });

    await waitFor(() => {
      expect(current().location.key).toBe(below);
    });
    expect(current().location.state).toBeNull();
    expect(screen.getByText("cerrada")).toBeInTheDocument();
    expect(mockOnBack).not.toHaveBeenCalled();
    await goBack();
    expect(current().location.pathname).toBe("/vehicles");
  });

  it("should wait for an entry on its way when release is called, take it out and then resolve (R11)", async () => {
    renderProbe(["/vehicles", "/vehicles/42"], false, "closeAndRelease");
    const below = current().location.key;

    act(() => {
      current().setOpen(true);
    });

    await waitFor(() => {
      expect(released).toEqual([below]);
    });
    expect(current().location.key).toBe(below);
    expect(current().location.state).toBeNull();
    expect(mockOnBack).not.toHaveBeenCalled();
    await goBack();
    expect(current().location.pathname).toBe("/vehicles");
  });
});
