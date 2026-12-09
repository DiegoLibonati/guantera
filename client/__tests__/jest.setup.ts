import "@testing-library/jest-dom";
import { toHaveNoViolations } from "jest-axe";

import { installMatchMedia, resetMediaQueries } from "@tests/__mocks__/matchMedia.mock";

expect.extend(toHaveNoViolations);

installMatchMedia();

beforeEach(() => {
  resetMediaQueries();
  document.documentElement.style.fontSize = "16px";
});

HTMLElement.prototype.showPopover = function showPopover(this: HTMLElement): void {
  this.setAttribute("data-popover-open", "");
};

HTMLElement.prototype.hidePopover = function hidePopover(this: HTMLElement): void {
  this.removeAttribute("data-popover-open");
};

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
