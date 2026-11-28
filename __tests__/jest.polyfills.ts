import * as NodeUtil from "node:util";

Object.defineProperties(globalThis, {
  TextDecoder: {
    value: NodeUtil.TextDecoder,
    writable: true,
    configurable: true,
  },
  TextEncoder: {
    value: NodeUtil.TextEncoder,
    writable: true,
    configurable: true,
  },
});
