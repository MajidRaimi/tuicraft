const SOCKET = "web-capture";

export class CaptureError extends Error {
  override name = "CaptureError";
}

export interface SessionOptions {
  cwd: string;
  cols: number;
  rows: number;
  env: Record<string, string>;
}

const clientEnv = {
  HOME: process.env.HOME ?? "/tmp",
  PATH: process.env.PATH ?? "/usr/bin:/bin",
  LANG: "C.UTF-8",
  TERM: "xterm-256color",
};

function run(args: string[]): { code: number; stdout: string; stderr: string } {
  const result = Bun.spawnSync(["tmux", "-L", SOCKET, "-f", "/dev/null", ...args], { env: clientEnv });
  return { code: result.exitCode ?? 1, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

export function tmux(args: string[]): string {
  const result = run(args);
  if (result.code !== 0) throw new CaptureError(`tmux ${args.join(" ")} failed: ${result.stderr.trim()}`);
  return result.stdout;
}

export function killServer(): void {
  run(["kill-server"]);
}

export function startSession({ cwd, cols, rows, env }: SessionOptions): string {
  killServer();
  clientEnv.PATH = env.PATH ?? clientEnv.PATH;
  const envArgs = Object.entries(env).flatMap(([key, value]) => ["-e", `${key}=${value}`]);
  tmux([
    "new-session",
    "-d",
    "-s",
    "capture",
    "-x",
    String(cols),
    "-y",
    String(rows),
    ...envArgs,
    "-c",
    cwd,
    "bash",
    "--norc",
    "--noprofile",
  ]);
  tmux(["set-option", "-g", "status", "off"]);
  return paneIds()[0] ?? "%0";
}

export function paneIds(): string[] {
  return tmux(["list-panes", "-t", "capture", "-F", "#{pane_id}"]).trim().split("\n").filter(Boolean);
}

export function capturePane(pane: string): string {
  return tmux(["capture-pane", "-e", "-p", "-t", pane]);
}

export function plainPane(pane: string): string {
  return tmux(["capture-pane", "-p", "-t", pane]);
}

export function typeLine(pane: string, text: string): void {
  tmux(["send-keys", "-t", pane, "-l", "--", text]);
  tmux(["send-keys", "-t", pane, "Enter"]);
}

export function pressKey(pane: string, key: string): void {
  tmux(["send-keys", "-t", pane, key]);
}

export function resizePane(pane: string, cols: number): void {
  tmux(["resize-pane", "-t", pane, "-x", String(cols)]);
}

export async function waitUntil(check: () => boolean, timeoutMs: number, what: string): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (check()) return;
    await Bun.sleep(150);
  }
  throw new CaptureError(`timed out waiting for ${what}`);
}
