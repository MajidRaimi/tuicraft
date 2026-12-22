export function setFlag(element: Element | null, name: string, on: boolean): void {
  if (!element) return;
  if (on) element.setAttribute(name, "");
  else element.removeAttribute(name);
}
