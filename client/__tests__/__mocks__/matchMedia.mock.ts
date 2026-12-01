type ChangeListener = (event: MediaQueryListEvent) => void;

const COARSE_POINTER_QUERY = "(pointer: coarse)";

const listeners = new Set<ChangeListener>();

let coarsePointer = false;

const createMediaQueryList = (query: string): MediaQueryList => {
  const watchesPointer = query === COARSE_POINTER_QUERY;
  const add = (type: string, listener: ChangeListener): void => {
    if (type === "change" && watchesPointer) listeners.add(listener);
  };
  const remove = (type: string, listener: ChangeListener): void => {
    if (type === "change") listeners.delete(listener);
  };
  const mediaQueryList = {
    media: query,
    onchange: null,
    get matches(): boolean {
      return watchesPointer && coarsePointer;
    },
    addEventListener: add,
    removeEventListener: remove,
    addListener: (listener: ChangeListener): void => {
      add("change", listener);
    },
    removeListener: (listener: ChangeListener): void => {
      remove("change", listener);
    },
    dispatchEvent: (): boolean => true,
  };
  return mediaQueryList as unknown as MediaQueryList;
};

export const installMatchMedia = (): void => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: createMediaQueryList,
  });
};

export const countPointerListeners = (): number => listeners.size;

export const setCoarsePointer = (coarse: boolean): void => {
  if (coarsePointer === coarse) return;
  coarsePointer = coarse;
  const event = { matches: coarse, media: COARSE_POINTER_QUERY } as MediaQueryListEvent;
  listeners.forEach((listener) => {
    listener(event);
  });
};
