import { useKeyboard } from "@opentui/react";
import { useCallback, useRef, useState } from "react";
import { agentText } from "../../../shared/agent-text.ts";
import type { LeafProps } from "../../spec/schema.ts";
import { fill } from "../resolve.ts";

export function agentMessage(template: string, values: Record<string, string>): string {
  return agentText(fill(template, values));
}

export interface Sent<T> {
  value: T;
  text: string;
}

export interface SendOnce<T> {
  sent: Sent<T> | undefined;
  sendOnce: (value: T, text: string) => void;
}

export function useSendOnce<T>(send: (text: string) => void): SendOnce<T> {
  const [sent, setSent] = useState<Sent<T>>();
  const locked = useRef(false);
  const sendOnce = useCallback(
    (value: T, text: string) => {
      if (locked.current) return;
      locked.current = true;
      const exact = agentText(text);
      setSent({ value, text: exact });
      send(exact);
    },
    [send],
  );
  return { sent, sendOnce };
}

export type KeyBindings = Partial<Record<string, () => void>>;

export function useBlockKeys(active: boolean, bindings: KeyBindings): void {
  useKeyboard((key) => {
    if (active) bindings[key.name]?.();
  });
}

export const SUBMIT_KEYS = ["return", "enter"] as const;

export function bindAll(names: readonly string[], action: () => void): KeyBindings {
  return Object.fromEntries(names.map((name) => [name, action]));
}

export interface Cursor {
  index: number;
  move: (delta: number) => void;
}

export function useCursor(count: number): Cursor {
  const [index, setIndex] = useState(0);
  const move = useCallback(
    (delta: number) => setIndex((current) => (count > 0 ? (current + delta + count) % count : 0)),
    [count],
  );
  return { index: count > 0 ? Math.min(index, count - 1) : 0, move };
}

export function cursorKeys(cursor: Cursor): KeyBindings {
  return {
    ...bindAll(["up", "k"], () => cursor.move(-1)),
    ...bindAll(["down", "j"], () => cursor.move(1)),
  };
}

export interface ChoiceOption {
  label: string;
  value: string;
}

export function toChoiceOptions(options: LeafProps<"choose">["options"]): ChoiceOption[] {
  const normalized = options.map((option) =>
    typeof option === "string" ? { label: option, value: option } : option,
  );
  return normalized.filter(
    (option, index) => normalized.findIndex((other) => other.value === option.value) === index,
  );
}
