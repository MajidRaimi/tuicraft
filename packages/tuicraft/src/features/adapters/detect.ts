import { createKittyAdapter } from "./kitty.ts";
import { createRexAdapter } from "./rex.ts";
import { createTmuxAdapter } from "./tmux.ts";
import {
  ADAPTER_NAMES,
  type AdapterFactory,
  type AdapterName,
  type Exec,
  type PaneAdapter,
} from "./types.ts";
import { createWeztermAdapter } from "./wezterm.ts";
import { createZellijAdapter } from "./zellij.ts";

export const adapterFactories: Record<AdapterName, AdapterFactory> = {
  rex: createRexAdapter,
  tmux: createTmuxAdapter,
  wezterm: createWeztermAdapter,
  kitty: createKittyAdapter,
  zellij: createZellijAdapter,
};

export const DETECTION_ORDER: readonly AdapterName[] = ["tmux", "zellij", "rex", "wezterm", "kitty"];

export function isAdapterName(name: string): name is AdapterName {
  return (ADAPTER_NAMES as readonly string[]).includes(name);
}

export function adapterByName(name: string, exec: Exec): PaneAdapter | null {
  return isAdapterName(name) ? adapterFactories[name](exec) : null;
}

export function detectAdapter(env: NodeJS.ProcessEnv, exec: Exec): PaneAdapter | null {
  const forced = env.TUICRAFT_ADAPTER;
  if (forced) return adapterByName(forced, exec);
  for (const name of DETECTION_ORDER) {
    const adapter = adapterFactories[name](exec);
    if (adapter.detect(env)) return adapter;
  }
  return null;
}
