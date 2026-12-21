import { mkdirSync } from "node:fs";
import { homedir, tmpdir, userInfo } from "node:os";
import { join } from "node:path";

function privateDir(path: string): string {
  mkdirSync(path, { recursive: true, mode: 0o700 });
  return path;
}

export function runtimeDir(env: NodeJS.ProcessEnv = process.env): string {
  const base = env.XDG_RUNTIME_DIR ?? join(tmpdir(), `tuicraft-${userInfo().uid}`);
  return privateDir(join(base, "tuicraft"));
}

export function stateDir(env: NodeJS.ProcessEnv = process.env): string {
  return privateDir(join(env.XDG_STATE_HOME ?? join(homedir(), ".local", "state"), "tuicraft"));
}

export function configDir(env: NodeJS.ProcessEnv = process.env): string {
  return privateDir(join(env.XDG_CONFIG_HOME ?? join(homedir(), ".config"), "tuicraft"));
}

export function socketPath(sessionKey: string, env: NodeJS.ProcessEnv = process.env): string {
  return join(runtimeDir(env), `${sessionKey}.sock`);
}
