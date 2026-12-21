import { SETTLE_MS } from "./constants.ts";
import type { Delivery, ExecResult, Wait } from "./types.ts";

export function singleLine(text: string): string {
  return text.replace(/\s*\n\s*/g, " ").trim();
}

export function landed(screen: string, text: string): boolean {
  const probe = singleLine(text).slice(0, 24);
  return probe.length > 0 && screen.replace(/\s+/g, " ").includes(probe.replace(/\s+/g, " "));
}

export const settle: Wait = (ms = SETTLE_MS) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function failureText(result: ExecResult): string {
  return (
    (result.stderr.trim() || result.stdout.trim() || `exited with code ${result.code}`).split("\n")[0] ?? ""
  );
}

export interface PaneTyping {
  type(line: string): Promise<ExecResult>;
  enter(): Promise<ExecResult>;
  capture(): Promise<ExecResult>;
  explain?(result: ExecResult): string;
}

export async function typeAndConfirm(pane: PaneTyping, text: string, wait: Wait): Promise<Delivery> {
  const explain = pane.explain ?? failureText;
  const line = singleLine(text);
  const typed = await pane.type(line);
  if (typed.code !== 0) return { sent: false, confirmed: false, detail: explain(typed) };
  await wait();
  const enter = await pane.enter();
  if (enter.code !== 0) {
    return { sent: false, confirmed: false, detail: `typed the text but Enter failed: ${explain(enter)}` };
  }
  await wait();
  const screen = await pane.capture();
  return { sent: true, confirmed: screen.code === 0 && landed(screen.stdout, line) };
}
