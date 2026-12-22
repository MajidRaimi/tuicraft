import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import type { ColorMode } from "../../../src/shared/terminal/types";
import {
  stageClaudeEnv,
  stageCliWrapper,
  stagePrivateDir,
  stageStorefront,
  stageTmuxConfig,
  stageXdg,
} from "./project";
import { type Marker, META_FILE, type RawMeta, type RawSample, SAMPLES_FILE } from "./raw";
import { RecordError, startTmuxSession, type TmuxSession, waitFor } from "./session";

const WEB = resolve(import.meta.dirname, "../../..");
const REPO = resolve(WEB, "../..");
const PKG = join(REPO, "packages/tuicraft");
const PLUGIN = join(REPO, "plugin");
const COLS = 200;
const ROWS = 48;
const INTERVAL_MS = 600;
const SECOND = 1000;
const MINUTE = 60 * SECOND;

const PROMPT =
  "Orders of $50 or more should ship free. Plan this change first: show the plan as a live tuicraft app with the steps and an approve block, then wait for my approval in the sidecar. Once I approve, implement it, run the tests, and tick each step off in the app as you go.";

const APPROVE_HINTS = ["y approve", "y or enter to approve"];
const BUSY_MARKER = "esc to interrupt";
const STEPS_DONE = /(\d+)\/(\d+) done/;
const TRUST_CHOICE = /❯ Yes, I trust this folder/;

function write(text: string): void {
  process.stdout.write(`${text}\n`);
}

function options(): { mode: ColorMode; raw: string; cli: string | undefined } {
  const { values } = parseArgs({
    options: {
      mode: { type: "string", default: "dark" },
      raw: { type: "string" },
      cli: { type: "string" },
    },
  });
  const mode = values.mode === "light" ? "light" : "dark";
  return { mode, raw: values.raw ?? join(tmpdir(), `tuicraft-hero-raw-${mode}`), cli: values.cli };
}

function resolveCli(published: string | undefined): string {
  if (published) return resolve(published);
  const result = Bun.spawnSync(["bun", "run", "build"], { cwd: PKG });
  if (result.exitCode !== 0) throw new RecordError(`tuicraft build failed: ${result.stderr.toString()}`);
  return join(PKG, "dist", "cli.js");
}

function claudeCommand(mode: ColorMode): string[] {
  const settings = JSON.stringify({
    theme: mode,
    disableAllHooks: true,
    spinnerTipsEnabled: false,
    promptSuggestionEnabled: false,
    autoMemoryEnabled: false,
    claudeMdExcludes: [join(homedir(), ".claude", "CLAUDE.md"), join(homedir(), ".claude", "rules", "**")],
  });
  return [
    "claude",
    "--plugin-dir",
    PLUGIN,
    "--dangerously-skip-permissions",
    "--strict-mcp-config",
    "--settings",
    settings,
  ];
}

interface Recorder {
  session: TmuxSession;
  meta: RawMeta;
  raw: string;
  sampling: boolean;
}

function agentPane(recorder: Recorder): string {
  return recorder.session.panes()[0]?.id ?? "";
}

function sidecarPane(recorder: Recorder): string | undefined {
  return recorder.session.panes()[1]?.id;
}

function agentText(recorder: Recorder): string {
  return recorder.session.plain(agentPane(recorder));
}

function sidecarText(recorder: Recorder): string {
  const pane = sidecarPane(recorder);
  return pane ? recorder.session.plain(pane) : "";
}

function mark(recorder: Recorder, marker: Marker): void {
  recorder.meta.markers[marker] = Date.now();
  writeFileSync(join(recorder.raw, META_FILE), `${JSON.stringify(recorder.meta, null, 2)}\n`);
  write(`  ${marker}`);
}

async function sample(recorder: Recorder): Promise<void> {
  const file = join(recorder.raw, SAMPLES_FILE);
  while (recorder.sampling) {
    const at = Date.now();
    try {
      const panes = recorder.session
        .panes()
        .map((pane) => ({ ...pane, ansi: recorder.session.capture(pane.id) }));
      const entry: RawSample = { at, panes };
      appendFileSync(file, `${JSON.stringify(entry)}\n`);
    } catch (error) {
      if (recorder.sampling) throw error;
    }
    await Bun.sleep(Math.max(0, INTERVAL_MS - (Date.now() - at)));
  }
}

function lastScreens(recorder: Recorder): string {
  try {
    return `${agentText(recorder)}\n\n${sidecarText(recorder)}`;
  } catch (error) {
    return `the tmux session had already ended: ${String(error)}`;
  }
}

async function waitIdle(recorder: Recorder, timeoutMs: number): Promise<void> {
  let quiet = 0;
  await waitFor(
    () => {
      quiet = agentText(recorder).includes(BUSY_MARKER) ? 0 : quiet + 1;
      return quiet >= 6;
    },
    timeoutMs,
    "Claude Code to finish its turn",
    500,
  );
}

async function passFolderTrust(recorder: Recorder): Promise<void> {
  await waitFor(
    () => /Trust this folder|bypass permissions on/.test(agentText(recorder)),
    60 * SECOND,
    "Claude Code to start",
  );
  if (agentText(recorder).includes("Trust this folder")) {
    await Bun.sleep(1500);
    await waitFor(
      () => {
        if (TRUST_CHOICE.test(agentText(recorder))) return true;
        recorder.session.press(agentPane(recorder), "Down");
        return false;
      },
      15 * SECOND,
      "the folder trust choice to move to yes",
      700,
    );
    recorder.session.press(agentPane(recorder), "Enter");
  }
  await waitFor(() => agentText(recorder).includes("bypass permissions on"), 60 * SECOND, "the prompt box");
  await Bun.sleep(2 * SECOND);
}

function allStepsDone(text: string): boolean {
  const match = STEPS_DONE.exec(text);
  return Boolean(match && match[1] === match[2]);
}

async function drive(recorder: Recorder): Promise<void> {
  const { session } = recorder;
  await passFolderTrust(recorder);
  session.type(agentPane(recorder), PROMPT);
  mark(recorder, "prompt-typed");
  await Bun.sleep(1500);
  session.press(agentPane(recorder), "Enter");
  mark(recorder, "prompt-sent");
  await waitFor(() => session.panes().length > 1, 8 * MINUTE, "the sidecar pane", 500);
  mark(recorder, "sidecar-opened");
  await waitFor(() => sidecarText(recorder).includes("allow and run"), MINUTE, "the armed trust screen");
  mark(recorder, "trust-armed");
  await Bun.sleep(2500);
  session.press(sidecarPane(recorder) ?? "", "y");
  await waitFor(() => !sidecarText(recorder).includes('Allow "'), 10 * SECOND, "the trust screen to close");
  mark(recorder, "trust-approved");
  await waitFor(
    () => APPROVE_HINTS.some((hint) => sidecarText(recorder).includes(hint)),
    2 * MINUTE,
    "the approve block",
  );
  await waitIdle(recorder, 6 * MINUTE);
  await Bun.sleep(2 * SECOND);
  mark(recorder, "approve-ready");
  session.press(sidecarPane(recorder) ?? "", "Tab");
  await Bun.sleep(900);
  session.press(sidecarPane(recorder) ?? "", "y");
  mark(recorder, "approve-pressed");
  await waitFor(() => sidecarText(recorder).includes("✓ sent:"), 30 * SECOND, "the sent confirmation");
  await waitFor(() => agentText(recorder).includes(BUSY_MARKER), MINUTE, "Claude Code to pick up the answer");
  mark(recorder, "answer-landed");
  await waitFor(() => allStepsDone(sidecarText(recorder)), 15 * MINUTE, "every step to be done", 1000);
  await waitIdle(recorder, 5 * MINUTE);
  mark(recorder, "steps-done");
  await Bun.sleep(4 * SECOND);
}

async function main(): Promise<void> {
  const { mode, raw, cli: published } = options();
  rmSync(raw, { recursive: true, force: true });
  mkdirSync(raw, { recursive: true });
  const root = mkdtempSync("/tmp/tuicraft-demo-");
  const cli = resolveCli(published);
  const project = stageStorefront(root);
  const bin = stageCliWrapper(root, cli);
  const socket = `tuicraft-hero-${process.pid}-${Date.now()}`;
  const session = startTmuxSession({
    socket,
    configFile: stageTmuxConfig(root),
    cwd: project,
    cols: COLS,
    rows: ROWS,
    env: {
      PATH: `${bin}:${process.env.PATH ?? "/usr/bin:/bin"}`,
      ...stageXdg(root),
      TUICRAFT_MODE: mode,
      TUICRAFT_ADAPTER: "tmux",
      COLORTERM: "truecolor",
      CLAUDE_CODE_TMPDIR: stagePrivateDir(root, "claude-tmp"),
      CLAUDE_ENV_FILE: stageClaudeEnv(root, bin),
      CLAUDE_CODE_DISABLE_ADVISOR_TOOL: "1",
      CLAUDE_CODE_ENABLE_PROMPT_SUGGESTION: "false",
    },
    command: claudeCommand(mode),
  });
  const meta: RawMeta = {
    mode,
    cols: COLS,
    rows: ROWS,
    intervalMs: INTERVAL_MS,
    prompt: PROMPT,
    startedAt: new Date().toISOString(),
    markers: {},
  };
  const recorder: Recorder = { session, meta, raw, sampling: true };
  write(`recording ${mode} on tmux socket ${socket} into ${raw}`);
  const sampler = sample(recorder);
  try {
    await drive(recorder);
  } catch (error) {
    writeFileSync(join(raw, "failure.txt"), `${String(error)}\n\n${lastScreens(recorder)}`);
    throw error;
  } finally {
    recorder.sampling = false;
    await sampler;
    session.kill();
    rmSync(root, { recursive: true, force: true });
  }
  write(`recorded ${raw}`);
}

await main();
