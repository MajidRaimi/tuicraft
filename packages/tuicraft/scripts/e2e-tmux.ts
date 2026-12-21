import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const entry = process.argv.includes("--dist") ? join(root, "dist", "cli.js") : join(root, "src", "cli.ts");
const appPath = join(root, "examples", "plan.yaml");
const approveText = "echo tuicraft-approved-phase-2";
const approveOutput = "tuicraft-approved-phase-2";
const pushedStep = "Ship phase 2 from e2e";
const serverName = `tuicraft-e2e-${process.pid}`;
const work = mkdtempSync(join(tmpdir(), "tce2e-"));
const WAIT_MS = 20_000;

const env: NodeJS.ProcessEnv = {
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  LANG: process.env.LANG ?? "C.UTF-8",
  TERM: "xterm-256color",
  PS1: "$ ",
  XDG_CONFIG_HOME: join(work, "c"),
  XDG_STATE_HOME: join(work, "s"),
  XDG_RUNTIME_DIR: join(work, "r"),
};

function log(message: string): void {
  process.stdout.write(`e2e: ${message}\n`);
}

function quote(value: string): string {
  return `'${value.replaceAll("'", "'\\''")}'`;
}

function tmux(args: string[]): string {
  const result = spawnSync("tmux", ["-L", serverName, ...args], { env, encoding: "utf8" });
  if (result.status !== 0) throw new Error(`tmux ${args.join(" ")} failed: ${result.stderr.trim()}`);
  return result.stdout;
}

function capture(pane: string): string {
  return tmux(["capture-pane", "-p", "-J", "-t", pane, "-S", "-200"]);
}

async function waitUntil(label: string, check: () => boolean): Promise<void> {
  const deadline = Date.now() + WAIT_MS;
  while (!check()) {
    if (Date.now() > deadline) throw new Error(`timed out waiting for ${label}`);
    await Bun.sleep(100);
  }
  log(`ok: ${label}`);
}

function startServer(): string {
  const config = join(work, "tmux.conf");
  writeFileSync(
    config,
    "set -g default-terminal tmux-256color\nset -g escape-time 0\nset -g history-limit 5000\n",
  );
  mkdirSync(join(work, "r"), { recursive: true, mode: 0o700 });
  tmux(["-f", config, "new-session", "-d", "-s", "e2e", "-x", "220", "-y", "50", "-c", work, "sh"]);
  return tmux(["display-message", "-p", "-t", "e2e", "#{pane_id}"]).trim();
}

function sidecarPane(origin: string): string | undefined {
  return tmux(["list-panes", "-t", "e2e", "-F", "#{pane_id}"])
    .split("\n")
    .map((line) => line.trim())
    .find((pane) => pane && pane !== origin);
}

function pushStep(origin: string): string {
  const socket = tmux(["display-message", "-p", "#{socket_path}"]).trim();
  const steps = JSON.stringify([
    { title: "Read the current auth flow", status: "done" },
    { title: "Add the OAuth provider", status: "done" },
    { title: pushedStep, status: "active" },
  ]);
  const result = spawnSync(process.execPath, [entry, "push", "steps", steps], {
    env: { ...env, TMUX: `${socket},0,0`, TMUX_PANE: origin },
    encoding: "utf8",
  });
  if (result.status !== 0) throw new Error(`tuicraft push failed: ${result.stderr.trim()}`);
  return result.stdout.trim();
}

function confirmedAction(): boolean {
  const path = join(work, "s", "tuicraft", "actions.jsonl");
  if (!existsSync(path)) return false;
  return readFileSync(path, "utf8")
    .split("\n")
    .filter(Boolean)
    .some((line) => {
      const record = JSON.parse(line) as { text: string; delivery: { sent: boolean; confirmed: boolean } };
      return record.text === approveText && record.delivery.sent && record.delivery.confirmed;
    });
}

function trustApproved(): boolean {
  const path = join(work, "c", "tuicraft", "trust.json");
  return existsSync(path) && readFileSync(path, "utf8").includes('"Auth rollout"');
}

async function run(): Promise<void> {
  const origin = startServer();
  log(`tmux server ${serverName}, origin pane ${origin}`);

  tmux([
    "send-keys",
    "-t",
    origin,
    "-l",
    `${quote(process.execPath)} ${quote(entry)} open ${quote(appPath)}`,
  ]);
  tmux(["send-keys", "-t", origin, "Enter"]);
  await waitUntil("open reported the app", () => capture(origin).includes('opened "Auth rollout"'));

  const sidecar = sidecarPane(origin);
  if (!sidecar) throw new Error("no sidecar pane was opened");
  await waitUntil("sidecar shows the trust screen", () => capture(sidecar).includes('Allow "Auth rollout"?'));
  tmux(["send-keys", "-t", sidecar, "y"]);
  await Bun.sleep(300);
  if (trustApproved()) throw new Error("a key pressed as the trust screen appeared approved the app");
  await waitUntil("trust screen accepts keys", () => capture(sidecar).includes("Y allow and run"));

  tmux(["send-keys", "-t", sidecar, "y"]);
  await waitUntil("trust approval was stored", trustApproved);
  await waitUntil("sidecar renders the app", () => capture(sidecar).includes("Server clock"));

  const pushed = pushStep(origin);
  if (pushed !== "updated steps in 1 app") throw new Error(`unexpected push reply: ${pushed}`);
  await waitUntil("sidecar shows the pushed step", () => capture(sidecar).includes(pushedStep));

  tmux(["send-keys", "-t", sidecar, "Tab"]);
  await Bun.sleep(200);
  tmux(["send-keys", "-t", sidecar, "y"]);
  await waitUntil("origin pane ran the approve text", () =>
    capture(origin)
      .split("\n")
      .some((line) => line.trim() === approveOutput),
  );
  await waitUntil("actions.jsonl records a confirmed delivery", confirmedAction);
  await waitUntil("sidecar shows the delivery confirmation", () => capture(sidecar).includes("delivered:"));
}

function dumpPanes(): void {
  try {
    for (const pane of tmux(["list-panes", "-t", "e2e", "-F", "#{pane_id}"]).split("\n").filter(Boolean)) {
      console.error(`----- pane ${pane} -----\n${capture(pane)}`);
    }
  } catch (error) {
    console.error(`could not capture panes: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function cleanUp(): void {
  spawnSync("tmux", ["-L", serverName, "kill-server"], { env });
  rmSync(work, { recursive: true, force: true });
}

try {
  await run();
  log(`passed using ${entry}`);
} catch (error) {
  console.error(`e2e failed: ${error instanceof Error ? error.message : String(error)}`);
  dumpPanes();
  process.exitCode = 1;
} finally {
  cleanUp();
}
