import { chmodSync, lstatSync, mkdirSync } from "node:fs";
import { homedir, tmpdir, userInfo } from "node:os";
import { join } from "node:path";

type Env = NodeJS.ProcessEnv;

export class UnsafeDirectoryError extends Error {
  constructor(path: string, reason: string) {
    super(`refusing to use ${path}: ${reason}`);
    this.name = "UnsafeDirectoryError";
  }
}

function privateDir(path: string): string {
  mkdirSync(path, { recursive: true, mode: 0o700 });
  const stats = lstatSync(path);
  if (stats.isSymbolicLink() || !stats.isDirectory())
    throw new UnsafeDirectoryError(path, "it is not a plain directory");
  const uid = process.getuid?.();
  if (uid !== undefined && stats.uid !== uid)
    throw new UnsafeDirectoryError(path, "it belongs to another user");
  if ((stats.mode & 0o077) !== 0) chmodSync(path, 0o700);
  return path;
}

function fallbackRuntimeBase(): string {
  return join(tmpdir(), `tuicraft-${userInfo().uid}`);
}

function xdg(env: Env, name: string, fallback: string): string {
  const value = env[name];
  return value ? value : fallback;
}

export function runtimeHome(env: Env = process.env): string {
  return join(xdg(env, "XDG_RUNTIME_DIR", fallbackRuntimeBase()), "tuicraft");
}

export function stateHome(env: Env = process.env): string {
  return join(xdg(env, "XDG_STATE_HOME", join(homedir(), ".local", "state")), "tuicraft");
}

export function configHome(env: Env = process.env): string {
  return join(xdg(env, "XDG_CONFIG_HOME", join(homedir(), ".config")), "tuicraft");
}

export function runtimeDir(env: Env = process.env): string {
  if (!env.XDG_RUNTIME_DIR) privateDir(fallbackRuntimeBase());
  return privateDir(runtimeHome(env));
}

export function stateDir(env: Env = process.env): string {
  return privateDir(stateHome(env));
}

export function configDir(env: Env = process.env): string {
  return privateDir(configHome(env));
}

export function globalAppsDir(env: Env = process.env): string {
  return join(configHome(env), "apps");
}

export function projectAppsDir(cwd: string): string {
  return join(cwd, ".tuicraft", "apps");
}

export function socketPath(sessionKey: string, env: Env = process.env): string {
  return join(runtimeDir(env), `${sessionKey}.sock`);
}

export function actionLogPath(env: Env = process.env): string {
  return join(stateDir(env), "actions.jsonl");
}
