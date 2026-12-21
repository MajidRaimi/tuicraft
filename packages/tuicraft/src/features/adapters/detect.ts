import { createRexAdapter } from "./rex.ts";
import { createTmuxAdapter } from "./tmux.ts";
import type { AdapterFactory, AdapterName, Exec, PaneAdapter } from "./types.ts";

export const adapterFactories: Partial<Record<AdapterName, AdapterFactory>> = {
  rex: createRexAdapter,
  tmux: createTmuxAdapter,
};

const PRIORITY: AdapterName[] = ["tmux", "zellij", "rex", "wezterm", "kitty"];

export function detectAdapter(env: NodeJS.ProcessEnv, exec: Exec): PaneAdapter | null {
  const forced = env.TUICRAFT_ADAPTER;
  if (forced) return adapterByName(forced, exec);
  for (const name of PRIORITY) {
    const factory = adapterFactories[name];
    if (!factory) continue;
    const adapter = factory(exec);
    if (adapter.detect(env)) return adapter;
  }
  return null;
}

export function adapterByName(name: string, exec: Exec): PaneAdapter | null {
  const factory = adapterFactories[name as AdapterName];
  return factory ? factory(exec) : null;
}
