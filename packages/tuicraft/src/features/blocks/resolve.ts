import type { SourceState } from "../sources/types.ts";
import { cellWidth, clipCells } from "./grid/width.ts";
import { spin } from "./spinner.ts";

export type Align = "left" | "right";

const NUMERIC = /^(?=.*\d)[-+]?(\d{1,3}(,\d{3})+|\d*)(\.\d+)?%?$/;
const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export function atPath(value: unknown, path: string | undefined): unknown {
  if (!path) return value;
  let current: unknown = value;
  for (const key of path.split(".").filter(Boolean)) {
    if (current === null || current === undefined) return undefined;
    current = (current as Record<string, unknown>)[key];
  }
  return current;
}

export const MAX_FILL_VALUE_LENGTH = 240;

function boundedValue(value: string): string {
  const characters = [...value];
  return characters.length > MAX_FILL_VALUE_LENGTH
    ? `${characters.slice(0, MAX_FILL_VALUE_LENGTH - 1).join("")}…`
    : value;
}

export function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : boundedValue(value);
  });
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export interface Binding {
  bind: string | undefined;
  path: string | undefined;
}

export function bindingOf(props: unknown): Binding {
  if (!isRecord(props)) return { bind: undefined, path: undefined };
  return {
    bind: typeof props.bind === "string" ? props.bind : undefined,
    path: typeof props.path === "string" ? props.path : undefined,
  };
}

export function asList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function displayValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean" || typeof value === "bigint")
    return String(value);
  return JSON.stringify(value) ?? "";
}

export function textOf(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (Array.isArray(value) && value.every((entry) => typeof entry === "string")) return value.join("\n");
  if (Array.isArray(value) || isRecord(value)) return JSON.stringify(value, null, 2);
  return String(value);
}

export function toNumber(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value !== "string" || value.trim() === "") return undefined;
  const parsed = Number(value.trim());
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function asNumbers(value: unknown): number[] {
  const list = typeof value === "string" ? value.split(/[\s,]+/) : asList(value);
  return list.map(toNumber).filter((entry): entry is number => entry !== undefined);
}

export function isNumeric(value: unknown): boolean {
  if (typeof value === "number") return Number.isFinite(value);
  return typeof value === "string" && value.trim() !== "" && NUMERIC.test(value.trim());
}

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function textWidth(text: string): number {
  return cellWidth(text);
}

export function truncate(text: string, width: number): string {
  return clipCells(text, width);
}

export function fitText(text: string, width: number, align: Align = "left"): string {
  const clipped = truncate(text, width);
  const padding = " ".repeat(Math.max(0, width - textWidth(clipped)));
  return align === "right" ? `${padding}${clipped}` : `${clipped}${padding}`;
}

export function placeholderText(source: SourceState | undefined, tick: number, emptyText: string): string {
  return source?.status === "loading" ? `${spin(tick)} Loading` : emptyText;
}
