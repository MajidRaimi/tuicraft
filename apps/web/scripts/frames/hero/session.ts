export class RecordError extends Error {
  override name = "RecordError";
}

export interface PaneInfo {
  id: string;
  width: number;
  height: number;
  left: number;
}

export interface SessionSpec {
  socket: string;
  configFile: string;
  cwd: string;
  cols: number;
  rows: number;
  env: Record<string, string>;
  command: string[];
}

export interface TmuxSession {
  panes: () => PaneInfo[];
  capture: (pane: string) => string;
  plain: (pane: string) => string;
  type: (pane: string, text: string) => void;
  press: (pane: string, key: string) => void;
  kill: () => void;
}

const clientEnv = {
  HOME: process.env.HOME ?? "/tmp",
  PATH: process.env.PATH ?? "/usr/bin:/bin",
  LANG: "C.UTF-8",
  TERM: "xterm-256color",
};

function runOn(socket: string, configFile: string, args: string[]): string {
  const result = Bun.spawnSync(["tmux", "-L", socket, "-f", configFile, ...args], { env: clientEnv });
  if (result.exitCode !== 0)
    throw new RecordError(`tmux ${args.join(" ")} failed: ${result.stderr.toString().trim()}`);
  return result.stdout.toString();
}

function parsePanes(listing: string): PaneInfo[] {
  return listing
    .trim()
    .split("\n")
    .filter(Boolean)
    .map((row) => {
      const [id = "", width = "0", height = "0", left = "0"] = row.split(" ");
      return { id, width: Number(width), height: Number(height), left: Number(left) };
    })
    .sort((a, b) => a.left - b.left);
}

export function startTmuxSession(spec: SessionSpec): TmuxSession {
  const tmux = (args: string[]) => runOn(spec.socket, spec.configFile, args);
  const envArgs = Object.entries(spec.env).flatMap(([key, value]) => ["-e", `${key}=${value}`]);
  tmux([
    "new-session",
    "-d",
    "-s",
    "hero",
    "-x",
    String(spec.cols),
    "-y",
    String(spec.rows),
    ...envArgs,
    "-c",
    spec.cwd,
    ...spec.command,
  ]);
  return {
    panes: () =>
      parsePanes(
        tmux(["list-panes", "-t", "hero", "-F", "#{pane_id} #{pane_width} #{pane_height} #{pane_left}"]),
      ),
    capture: (pane) => tmux(["capture-pane", "-e", "-p", "-t", pane]),
    plain: (pane) => tmux(["capture-pane", "-p", "-t", pane]),
    type: (pane, text) => tmux(["send-keys", "-t", pane, "-l", "--", text]),
    press: (pane, key) => tmux(["send-keys", "-t", pane, key]),
    kill: () => {
      Bun.spawnSync(["tmux", "-L", spec.socket, "kill-server"], { env: clientEnv });
    },
  };
}

export async function waitFor(
  check: () => boolean,
  timeoutMs: number,
  what: string,
  intervalMs = 250,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (check()) return;
    await Bun.sleep(intervalMs);
  }
  throw new RecordError(`timed out waiting for ${what}`);
}
