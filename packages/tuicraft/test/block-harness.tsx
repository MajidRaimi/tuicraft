import type { CapturedSpan, RGBA } from "@opentui/core";
import type { TestRendererSetup } from "@opentui/core/testing";
import { testRender } from "@opentui/react/test-utils";
import { act, type ReactNode, useSyncExternalStore } from "react";
import type { BlockContext } from "../src/features/blocks/types.ts";
import type { SourceState } from "../src/features/sources/types.ts";
import { resolveTheme } from "../src/features/themes/registry.ts";
import type { ThemeMode, ThemeTokens } from "../src/features/themes/types.ts";

export const WIDTHS = [40, 80, 120] as const;
const FRAME_HEIGHT = 40;
const SETTLE_TIMEOUT_MS = 10_000;
const SETTLE_STEP_MS = 20;
export const MODES = ["light", "dark"] as const satisfies readonly ThemeMode[];
export const VARIANTS = MODES.flatMap((mode) => WIDTHS.map((width) => ({ mode, width })));

export interface ContextOptions {
  mode?: ThemeMode;
  width?: number;
  focused?: boolean;
  tick?: number;
  send?: (text: string) => void;
  cwd?: string;
}

export function blockContext(options: ContextOptions = {}): BlockContext {
  return {
    theme: resolveTheme("neutral", options.mode ?? "dark"),
    width: options.width ?? 80,
    cwd: options.cwd ?? process.cwd(),
    appRevision: "test",
    focused: options.focused ?? false,
    tick: options.tick ?? 0,
    actions: { send: options.send ?? (() => undefined) },
  };
}

export function readySource(value: unknown): SourceState {
  return { status: "ready", value, updatedAt: 0 };
}

export function loadingSource(): SourceState {
  return { status: "loading", value: undefined, updatedAt: 0 };
}

export function errorSource(error: string): SourceState {
  return { status: "error", value: undefined, error, updatedAt: 0 };
}

export interface LiveValue<T> {
  get(): T;
  set(next: T): Promise<void>;
  subscribe(listener: () => void): () => void;
}

export function createLiveValue<T>(initial: T): LiveValue<T> {
  let current = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => current,
    set: async (next) => {
      await act(async () => {
        current = next;
        for (const listener of listeners) listener();
      });
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useLiveValue<T>(live: LiveValue<T>): T {
  return useSyncExternalStore(live.subscribe, live.get);
}

export interface RenderedBlock {
  setup: TestRendererSetup;
  frame(): string;
  styledFrame(): string;
  strayColors(): string[];
  colorOf(text: string): string | undefined;
  settle(done: () => boolean, timeoutMs?: number): Promise<boolean>;
  press(key: string): Promise<void>;
  rerender(): Promise<void>;
}

const rendered: TestRendererSetup[] = [];

export function destroyRendered(): void {
  for (const setup of rendered.splice(0)) setup.renderer.destroy();
}

function toHex(color: RGBA): string {
  return `#${color
    .toInts()
    .slice(0, 3)
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`;
}

function isTransparent(color: RGBA): boolean {
  return color.toInts()[3] === 0;
}

function tokenNames(tokens: ThemeTokens, extra: Record<string, string>): Map<string, string> {
  const names = new Map<string, string>();
  for (const [name, hex] of [...Object.entries(tokens), ...Object.entries(extra)]) {
    if (!names.has(hex.toLowerCase())) names.set(hex.toLowerCase(), name);
  }
  return names;
}

function trimFrame(frame: string): string {
  const lines = frame.split("\n").map((line) => line.trimEnd());
  while (lines.length && lines.at(-1) === "") lines.pop();
  return lines.join("\n");
}

function describeSpan(span: CapturedSpan, names: Map<string, string>): string | undefined {
  const hasBackground = !isTransparent(span.bg);
  const bg = hasBackground ? `/${names.get(toHex(span.bg)) ?? toHex(span.bg)}` : "";
  if (!span.text.trim()) return hasBackground ? bg : undefined;
  const fg = names.get(toHex(span.fg)) ?? toHex(span.fg);
  return `${fg}${bg} ${JSON.stringify(span.text.trimEnd())}`;
}

export interface RenderOptions {
  width: number;
  height?: number;
  tokens: ThemeTokens;
  extraColors?: Record<string, string>;
}

export async function renderBlock(node: ReactNode, options: RenderOptions): Promise<RenderedBlock> {
  const setup = await testRender(
    <box width={options.width} flexDirection="column">
      {node}
    </box>,
    { width: options.width, height: options.height ?? FRAME_HEIGHT },
  );
  rendered.push(setup);
  await setup.renderOnce();
  const names = tokenNames(options.tokens, options.extraColors ?? {});
  const spans = () => setup.captureSpans().lines.map((line) => line.spans);
  const nameOf = (color: RGBA) => names.get(toHex(color)) ?? toHex(color);
  return {
    setup,
    frame: () => trimFrame(setup.captureCharFrame()),
    styledFrame: () => {
      const colours = spans()
        .map((line, row) => ({ row, described: line.map((span) => describeSpan(span, names)) }))
        .map(({ row, described }) => ({ row, parts: described.filter((part) => part !== undefined) }))
        .filter(({ parts }) => parts.length > 0)
        .map(({ row, parts }) => `${row}: ${parts.join(" ")}`);
      return `${trimFrame(setup.captureCharFrame())}\n--- colours ---\n${colours.join("\n")}`;
    },
    strayColors: () => [
      ...new Set(
        spans()
          .flat()
          .flatMap((span) => [
            ...(span.text.trim() ? [toHex(span.fg)] : []),
            ...(isTransparent(span.bg) ? [] : [toHex(span.bg)]),
          ])
          .filter((hex) => !names.has(hex)),
      ),
    ],
    colorOf: (text: string) => {
      const span = spans()
        .flat()
        .find((candidate) => candidate.text.includes(text));
      return span ? nameOf(span.fg) : undefined;
    },
    settle: async (done: () => boolean, timeoutMs = SETTLE_TIMEOUT_MS) => {
      const deadline = Date.now() + timeoutMs;
      while (!done() && Date.now() < deadline) {
        await Bun.sleep(SETTLE_STEP_MS);
        await setup.renderOnce();
      }
      return done();
    },
    press: async (key: string) => {
      await act(async () => {
        setup.mockInput.pressKey(key);
      });
      await setup.renderOnce();
    },
    rerender: () => setup.renderOnce(),
  };
}
