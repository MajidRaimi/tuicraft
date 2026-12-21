import { appendFileSync } from "node:fs";
import { agentText } from "../../shared/agent-text.ts";
import { actionLogPath } from "../../shared/paths.ts";
import type { Delivery, PaneAdapter } from "../adapters/types.ts";

export interface ActionRecord {
  at: string;
  app: string;
  text: string;
  delivery: Delivery;
}

export async function deliver(
  adapter: PaneAdapter,
  origin: string,
  app: string,
  rawText: string,
): Promise<ActionRecord> {
  const text = agentText(rawText);
  let delivery: Delivery;
  try {
    delivery = await adapter.sendText(origin, text);
  } catch (error) {
    delivery = { sent: false, confirmed: false, detail: (error as Error).message };
  }
  const record = { at: new Date().toISOString(), app, text, delivery };
  appendFileSync(actionLogPath(), `${JSON.stringify(record)}\n`, { mode: 0o600 });
  return record;
}
