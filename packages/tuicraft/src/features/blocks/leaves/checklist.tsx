import { useKeyboard } from "@opentui/react";
import { useReducer } from "react";
import { agentText } from "../../../shared/agent-text.ts";
import type { ThemeTokens } from "../../themes/types.ts";
import { asList, fill, isRecord, placeholderText, truncate } from "../resolve.ts";
import type { BlockContext, LeafBlock } from "../types.ts";
import { MessagePreview } from "./prompt-card.tsx";

export interface ChecklistItem {
  label: string;
  checked: boolean;
}

const LABEL_KEYS = ["label", "title", "name", "text"] as const;
const CHECK_KEYS = ["checked", "done", "complete", "completed"] as const;
const MOVE_UP = new Set(["up", "k"]);
const MOVE_DOWN = new Set(["down", "j"]);

function asChecklistItem(value: unknown): ChecklistItem | undefined {
  if (typeof value === "string") return { label: value, checked: false };
  if (!isRecord(value)) return undefined;
  const label = LABEL_KEYS.map((key) => value[key]).find((entry) => typeof entry === "string");
  if (typeof label !== "string") return undefined;
  return { label, checked: CHECK_KEYS.some((key) => value[key] === true) };
}

export function asChecklistItems(value: unknown): ChecklistItem[] {
  return asList(value).flatMap((entry) => asChecklistItem(entry) ?? []);
}

export function checklistMessage(template: string, items: ChecklistItem[]): string {
  const labels = (checked: boolean) =>
    items
      .filter((item) => item.checked === checked)
      .map((item) => item.label)
      .join(", ");
  return fill(template, { checked: labels(true), unchecked: labels(false) });
}

export function clampCursor(cursor: number, count: number): number {
  return Math.max(0, Math.min(cursor, count - 1));
}

interface ChecklistEdits {
  overrides: Record<string, boolean>;
  cursor: number;
  sent: string | undefined;
}

export type ChecklistAction =
  | { type: "move"; to: number; count: number }
  | { type: "toggle"; item: ChecklistItem }
  | { type: "sent"; message: string };

export function checklistReducer(state: ChecklistEdits, action: ChecklistAction): ChecklistEdits {
  if (action.type === "move") return { ...state, cursor: clampCursor(action.to, action.count) };
  if (action.type === "toggle") {
    return { ...state, overrides: { ...state.overrides, [action.item.label]: !action.item.checked } };
  }
  return { ...state, sent: action.message };
}

const INITIAL_EDITS: ChecklistEdits = { overrides: {}, cursor: 0, sent: undefined };

export interface ChecklistState {
  items: ChecklistItem[];
  cursor: number;
  message: string | undefined;
  sent: string | undefined;
}

export function useChecklist(
  baseItems: ChecklistItem[],
  send: string | undefined,
  context: BlockContext,
): ChecklistState {
  const [edits, dispatch] = useReducer(checklistReducer, INITIAL_EDITS);
  const items = baseItems.map((item) => ({ ...item, checked: edits.overrides[item.label] ?? item.checked }));
  const cursor = clampCursor(edits.cursor, items.length);
  const current = items[cursor];
  const message = send ? agentText(checklistMessage(send, items)) : undefined;

  const submit = () => {
    if (message === undefined) return;
    context.actions.send(message);
    dispatch({ type: "sent", message });
  };

  useKeyboard((key) => {
    if (!context.focused || !current) return;
    if (MOVE_UP.has(key.name)) dispatch({ type: "move", to: cursor - 1, count: items.length });
    else if (MOVE_DOWN.has(key.name)) dispatch({ type: "move", to: cursor + 1, count: items.length });
    else if (key.name === "space") dispatch({ type: "toggle", item: current });
    else if (key.name === "return") submit();
  });

  return { items, cursor, message, sent: edits.sent };
}

interface RowProps {
  item: ChecklistItem;
  active: boolean;
  tokens: ThemeTokens;
}

function labelColor(item: ChecklistItem, active: boolean, tokens: ThemeTokens): string {
  if (active) return tokens.textStrong;
  return item.checked ? tokens.textMuted : tokens.text;
}

function ChecklistRow({ item, active, tokens }: RowProps) {
  return (
    <box flexDirection="row">
      <text>
        <span fg={tokens.accent}>{active ? "› " : "  "}</span>
        <span fg={item.checked ? tokens.success : tokens.textFaint}>{item.checked ? "[✓] " : "[ ] "}</span>
      </text>
      <box flexGrow={1} flexShrink={1}>
        <text fg={labelColor(item, active, tokens)} wrapMode="word">
          {active ? <strong>{item.label}</strong> : item.label}
        </text>
      </box>
    </box>
  );
}

function keyHint(send: string | undefined): string {
  return send ? "↑↓ move · space toggle · enter send" : "↑↓ move · space toggle";
}

export const Checklist: LeafBlock<"checklist"> = ({ props, data, source, context }) => {
  const { tokens } = context.theme;
  const { items, cursor, message, sent } = useChecklist(
    asChecklistItems(props.items ?? data),
    props.send,
    context,
  );
  const done = items.filter((item) => item.checked).length;
  return (
    <box flexDirection="column">
      {items.length === 0 ? (
        <text fg={tokens.textFaint}>{placeholderText(source, context.tick, "No items yet")}</text>
      ) : (
        <text
          fg={context.focused ? tokens.accent : tokens.textMuted}
        >{`${done}/${items.length} checked`}</text>
      )}
      {items.map((item, index) => (
        <ChecklistRow
          key={item.label}
          item={item}
          active={context.focused && index === cursor}
          tokens={tokens}
        />
      ))}
      {sent ? (
        <text fg={tokens.success} wrapMode="word">
          {`sent: ${sent}`}
        </text>
      ) : null}
      {context.focused && message ? <MessagePreview text={message} tokens={tokens} /> : null}
      {context.focused ? (
        <text fg={tokens.textFaint}>{truncate(keyHint(props.send), context.width)}</text>
      ) : null}
    </box>
  );
};
