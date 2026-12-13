export const expectAlertMessage = (alert: Element | null, ...classNames: string[]): void => {
  const icon = alert?.firstElementChild;
  expect(alert).toHaveClass("alert-message", ...classNames);
  expect(icon?.tagName.toLowerCase()).toBe("svg");
  expect(icon).toHaveClass("icon", "icon--control", "lucide-circle-alert");
  expect(icon).toHaveAttribute("aria-hidden", "true");
};

export const expectAlertRegion = (region: HTMLElement, text: string): void => {
  expect(region.children).toHaveLength(1);
  expect(region.firstElementChild).not.toHaveAttribute("role");
  expectAlertMessage(region.firstElementChild);
  expect(region).toHaveTextContent(text);
};

export const expectFieldErrorIcon = (field: HTMLElement): void => {
  const line = document.getElementById(field.getAttribute("aria-describedby") ?? "");
  expect(line).toHaveClass("field-hint", "field-hint--error");
  expect(line?.firstElementChild).toHaveClass("icon", "icon--error", "lucide-circle-alert");
};

export const expectNoIcon = (...elements: Element[]): void => {
  elements.forEach((element) => {
    expect(element.querySelector("svg")).toBeNull();
  });
};

const ICON_ONLY_IDS: readonly RegExp[] = [
  /^account-menu-button$/,
  /^vehicle-menu-button$/,
  /^service-record-\d+-edit$/,
  /^service-record-\d+-delete$/,
  /^[a-z-]+-toggle$/,
  /^window-close$/,
  /^paginator-previous$/,
  /^paginator-next$/,
];

export const expectNoAnnouncedIcon = (root: Element = document.body): void => {
  expect(root.querySelectorAll("svg:not([aria-hidden='true'])")).toHaveLength(0);
};

export const expectOnlyRn3IconButtons = (root: Element = document.body): void => {
  const iconOnly = Array.from(root.querySelectorAll("button, a")).filter(
    (element) => element.textContent.trim() === ""
  );
  const others = iconOnly.filter(
    (element) =>
      !ICON_ONLY_IDS.some((pattern) => pattern.test(element.id)) ||
      (element.id.endsWith("-toggle") && !element.classList.contains("password-field__toggle"))
  );
  expect(others.map((element) => element.outerHTML)).toEqual([]);
};
