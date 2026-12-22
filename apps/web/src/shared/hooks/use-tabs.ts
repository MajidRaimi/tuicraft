"use client";

import { type KeyboardEvent, useCallback, useRef, useState } from "react";

const NEXT_KEYS = new Set(["ArrowDown", "ArrowRight"]);
const PREVIOUS_KEYS = new Set(["ArrowUp", "ArrowLeft"]);

export interface TabKeys {
  register: (index: number) => (element: HTMLButtonElement | null) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

export interface Tabs extends TabKeys {
  selected: number;
  select: (index: number) => void;
}

function targetIndex(key: string, current: number, count: number): number | null {
  if (NEXT_KEYS.has(key)) return (current + 1) % count;
  if (PREVIOUS_KEYS.has(key)) return (current - 1 + count) % count;
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return null;
}

export function useTabKeys(count: number, selected: number, select: (index: number) => void): TabKeys {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const register = useCallback(
    (index: number) => (element: HTMLButtonElement | null) => {
      buttons.current[index] = element;
    },
    [],
  );

  const onKeyDown = useCallback(
    (event: KeyboardEvent<HTMLButtonElement>) => {
      const next = targetIndex(event.key, selected, count);
      if (next === null) return;
      event.preventDefault();
      select(next);
      buttons.current[next]?.focus();
    },
    [selected, count, select],
  );

  return { register, onKeyDown };
}

export function useTabs(count: number, initial = 0): Tabs {
  const [selected, setSelected] = useState(initial);
  const keys = useTabKeys(count, selected, setSelected);
  return { selected, select: setSelected, ...keys };
}
