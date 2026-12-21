import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { stateDir } from "../../shared/paths.ts";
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
  text: string,
): Promise<ActionRecord> {
  let delivery: Delivery;
  try {
    delivery = await adapter.sendText(origin, text);
  } catch (error) {
    delivery = { sent: false, confirmed: false, detail: (error as Error).message };
  }
  const record = { at: new Date().toISOString(), app, text, delivery };
  appendFileSync(join(stateDir(), "actions.jsonl"), `${JSON.stringify(record)}\n`, { mode: 0o600 });
  return record;
}
