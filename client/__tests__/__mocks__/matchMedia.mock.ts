type ChangeListener = (event: MediaQueryListEvent) => void;

const listeners = new Map<string, Set<ChangeListener>>();

const values = new Map<string, boolean>();

const listenersOf = (query: string): Set<ChangeListener> => {
  const existing = listeners.get(query);
  if (existing) return existing;
  const created = new Set<ChangeListener>();
  listeners.set(query, created);
  return created;
};

const createMediaQueryList = (query: string): MediaQueryList => {
  const add = (type: string, listener: ChangeListener): void => {
    if (type === "change") listenersOf(query).add(listener);
  };
  const remove = (type: string, listener: ChangeListener): void => {
    if (type === "change") listenersOf(query).delete(listener);
  };
  const mediaQueryList = {
    media: query,
    onchange: null,
    get matches(): boolean {
      return values.get(query) ?? false;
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

export const countMediaQueryListeners = (): number =>
  Array.from(listeners.values()).reduce((total, set) => total + set.size, 0);

export const setMediaQuery = (query: string, matches: boolean): void => {
  if ((values.get(query) ?? false) === matches) return;
  values.set(query, matches);
  const event = { matches, media: query } as MediaQueryListEvent;
  listenersOf(query).forEach((listener) => {
    listener(event);
  });
};

export const resetMediaQueries = (): void => {
  values.clear();
};
