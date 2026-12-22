export function stickyOffset(element: HTMLElement): number {
  return Number.parseFloat(getComputedStyle(element).top) || 0;
}

export interface PinnedRange {
  start: () => string;
  end: () => string;
}

export function pinnedRange(stage: HTMLElement): PinnedRange {
  return {
    start: () => `top top+=${stickyOffset(stage)}`,
    end: () => `bottom top+=${stickyOffset(stage) + stage.offsetHeight}`,
  };
}

export function offsetWithin(element: HTMLElement, ancestor: HTMLElement): { x: number; y: number } {
  let x = 0;
  let y = 0;
  let node: Element | null = element;
  while (node instanceof HTMLElement && node !== ancestor) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent;
  }
  return { x, y };
}
