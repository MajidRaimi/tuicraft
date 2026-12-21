import { socketPath } from "../../shared/paths.ts";
import { detectAdapter } from "../adapters/detect.ts";
import type { Exec, PaneAdapter } from "../adapters/types.ts";

export interface Session {
  adapter: PaneAdapter;
  origin: string;
  key: string;
  socket: string;
}

export function currentSession(env: NodeJS.ProcessEnv, exec: Exec): Session | null {
  const adapter = detectAdapter(env, exec);
  const origin = adapter?.originPane(env);
  if (!adapter || !origin) return null;
  const key = `${adapter.name}-${origin}`.replace(/[^\w-]+/g, "-").slice(0, 80);
  return { adapter, origin, key, socket: socketPath(key, env) };
}

export const NO_SESSION =
  "tuicraft needs to run inside Rex, tmux, WezTerm, Kitty or Zellij so it can open a pane next to you.";
