import { createHash } from "node:crypto";
import { socketPath } from "../../shared/paths.ts";
import { detectAdapter, isAdapterName } from "../adapters/detect.ts";
import type { AdapterName, Exec, PaneAdapter } from "../adapters/types.ts";

export interface Session {
  adapter: PaneAdapter;
  origin: string;
  key: string;
  socket: string;
}

export type SessionLookup = { ok: true; session: Session } | { ok: false; reason: string };

export const ORIGIN_VARIABLES: Record<AdapterName, string> = {
  rex: "REX_BLOCK",
  tmux: "TMUX_PANE",
  wezterm: "WEZTERM_PANE",
  kitty: "KITTY_WINDOW_ID",
  zellij: "ZELLIJ_PANE_ID",
};

export const NO_SESSION =
  "tuicraft needs to run inside Rex, tmux, WezTerm, Kitty or Zellij so it can open a pane next to you.";

const MAX_KEY_LENGTH = 40;

export function sessionKey(adapter: AdapterName, origin: string): string {
  const readable = `${adapter}-${origin}`.replace(/[^\w-]+/g, "-");
  if (readable.length <= MAX_KEY_LENGTH) return readable;
  const digest = createHash("sha256").update(readable).digest("hex").slice(0, 12);
  return `${readable.slice(0, MAX_KEY_LENGTH - 13)}-${digest}`;
}

export function findSession(env: NodeJS.ProcessEnv, exec: Exec): SessionLookup {
  const forced = env.TUICRAFT_ADAPTER;
  if (forced && !isAdapterName(forced)) {
    return {
      ok: false,
      reason: `TUICRAFT_ADAPTER="${forced}" is not an adapter; use one of ${Object.keys(ORIGIN_VARIABLES).join(", ")}`,
    };
  }
  const adapter = detectAdapter(env, exec);
  if (!adapter) return { ok: false, reason: NO_SESSION };
  const origin = adapter.originPane(env);
  if (!origin) {
    return {
      ok: false,
      reason: `${adapter.name} was selected but ${ORIGIN_VARIABLES[adapter.name]} is not set, so tuicraft cannot tell which pane is the agent's`,
    };
  }
  const problem = adapter.preflight?.(env);
  if (problem) return { ok: false, reason: problem };
  const key = sessionKey(adapter.name, origin);
  return { ok: true, session: { adapter, origin, key, socket: socketPath(key, env) } };
}
