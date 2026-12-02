import "@testing-library/jest-dom";
import { toHaveNoViolations } from "jest-axe";

import { installMatchMedia, setCoarsePointer } from "@tests/__mocks__/matchMedia.mock";

expect.extend(toHaveNoViolations);

installMatchMedia();

beforeEach(() => {
  setCoarsePointer(false);
});

HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement): void {
  this.setAttribute("open", "");
};

HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement): void {
  this.removeAttribute("open");
  this.dispatchEvent(new Event("close"));
};

URL.createObjectURL = function createObjectURL(): string {
  return "blob:guantera-test";
};

URL.revokeObjectURL = function revokeObjectURL(): void {
  return undefined;
};

Element.prototype.scrollIntoView = function scrollIntoView(): void {
  return undefined;
};

window.scrollTo = function scrollTo(): void {
  return undefined;
};
