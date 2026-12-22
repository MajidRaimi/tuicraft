import { appendFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { stageStorefront, stageXdg } from "../hero/project";
import { type Marker, META_FILE, type RawSample, SAMPLES_FILE } from "../hero/raw";
import { RecordError, startTmuxSession, type TmuxSession, waitFor } from "../hero/session";
import { type AgentProfile, profileFor } from "./profiles";
import type { AgentRawMeta } from "./raw";
import { agentCommand, installSkill, stageAgentEnv, stageAgentTmuxConfig, stageReleaseWrapper, TUICRAFT_RELEASE } from "./stage";

const COLS = 200;
const ROWS = 48;
const INTERVAL_MS = 600;
const SECOND = 1000;
const MINUTE = 60 * SECOND;
const MODE = "dark";

const PROMPT =
  "Orders of $50 or more should ship free. Plan this change first: show the plan as a live tuicraft app with the steps and an approve block, then wait for my approval in the sidecar. Once I approve, implement it, run the tests, and tick each step off in the app as you go.";

const APPROVE_HINTS = ["y approve", "y or enter to approve"];
const STEPS_DONE = /(\d+)\/(\d+) done/;
const IDLE_CHECKS = 6;
const SETTLED_CHECKS = 24;
const SIDECAR_STEADY_CHECKS = 16;

interface Recorder {
  profile: AgentProfile;
  session: TmuxSession;
  meta: AgentRawMeta;
  raw: string;
  sampling: boolean;
}

function write(text: string): void {
  process.stdout.write(`${text}\n`);
}

interface Options {
  profile: AgentProfile;
  raw: string;
  model: string;
  passEnv: string[];
}

function options(): Options {
  const { values } = parseArgs({
    options: {
      agent: { type: "string" },
      raw: { type: "string" },
      model: { type: "string" },
      "pass-env": { type: "string", default: "" },
    },
  });
  const profile = profileFor(values.agent ?? "");
  if (!values.model) throw new RecordError("pass --model <provider/model> for the agent to use");
  return {
    profile,
    model: values.model,
    passEnv: (values["pass-env"] ?? "").split(",").map((name) => name.trim()).filter(Boolean),
    raw: values.raw ?? join(tmpdir(), `tuicraft-agent-raw-${profile.id}`),
  };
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

function busy(recorder: Recorder): boolean {
  return recorder.profile.busy.test(agentText(recorder));
}

function saveMeta(recorder: Recorder): void {
  writeFileSync(join(recorder.raw, META_FILE), `${JSON.stringify(recorder.meta, null, 2)}\n`);
}

function mark(recorder: Recorder, marker: Marker): void {
  recorder.meta.markers[marker] = Date.now();
  saveMeta(recorder);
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

async function waitIdle(recorder: Recorder, checks: number, timeoutMs: number, what: string): Promise<void> {
  let quiet = 0;
  await waitFor(
    () => {
      quiet = busy(recorder) ? 0 : quiet + 1;
      return quiet >= checks;
    },
    timeoutMs,
    what,
    500,
  );
}

async function passAgentTrust(recorder: Recorder): Promise<void> {
  const { profile, session } = recorder;
  const { trustPrompt, trustChoice } = profile;
  await waitFor(
    () => profile.ready.test(agentText(recorder)) || Boolean(trustPrompt?.test(agentText(recorder))),
    2 * MINUTE,
    `${profile.label} to start`,
  );
  if (trustPrompt && trustChoice && trustPrompt.test(agentText(recorder))) {
    await Bun.sleep(1200);
    await waitFor(
      () => {
        if (trustChoice.test(agentText(recorder))) return true;
        session.press(agentPane(recorder), "Down");
        return false;
      },
      15 * SECOND,
      "the session-only trust choice",
      600,
    );
    session.press(agentPane(recorder), "Enter");
  }
  await waitFor(() => profile.ready.test(agentText(recorder)), MINUTE, `the ${profile.label} prompt`);
  await Bun.sleep(3 * SECOND);
}

async function waitForApproveReady(recorder: Recorder): Promise<void> {
  let quiet = 0;
  let steady = 0;
  let previous = "";
  await waitFor(
    () => {
      const sidecar = sidecarText(recorder);
      quiet = busy(recorder) ? 0 : quiet + 1;
      steady = sidecar === previous ? steady + 1 : 0;
      previous = sidecar;
      return quiet >= IDLE_CHECKS || steady >= SIDECAR_STEADY_CHECKS;
    },
    6 * MINUTE,
    `${recorder.profile.label} to wait for the approval`,
    500,
  );
}

function doneCount(text: string): string | undefined {
  const match = STEPS_DONE.exec(text);
  return match ? `${match[1]}/${match[2]}` : undefined;
}

function allDone(count: string | undefined): boolean {
  if (!count) return false;
  const [done, total] = count.split("/");
  return done === total;
}

async function waitForFinish(recorder: Recorder): Promise<void> {
  let quiet = 0;
  await waitFor(
    () => {
      const count = doneCount(sidecarText(recorder));
      if (count && !recorder.meta.doneCounts.includes(count)) {
        recorder.meta.doneCounts.push(count);
        saveMeta(recorder);
        write(`    ${count} done`);
      }
      quiet = busy(recorder) ? 0 : quiet + 1;
      return quiet >= (allDone(count) ? IDLE_CHECKS : SETTLED_CHECKS);
    },
    20 * MINUTE,
    `${recorder.profile.label} to finish`,
    500,
  );
}

async function drive(recorder: Recorder): Promise<void> {
  const { session, profile } = recorder;
  await passAgentTrust(recorder);
  session.type(agentPane(recorder), PROMPT);
  mark(recorder, "prompt-typed");
  await Bun.sleep(1500);
  session.press(agentPane(recorder), "Enter");
  mark(recorder, "prompt-sent");
  await waitFor(() => session.panes().length > 1, 10 * MINUTE, "the sidecar pane", 500);
  mark(recorder, "sidecar-opened");
  await waitFor(() => sidecarText(recorder).includes("allow and run"), MINUTE, "the armed trust screen");
  mark(recorder, "trust-armed");
  await Bun.sleep(2500);
  session.press(sidecarPane(recorder) ?? "", "y");
  await waitFor(() => !sidecarText(recorder).includes('Allow "'), 10 * SECOND, "the trust screen to close");
  await waitFor(
    () => APPROVE_HINTS.some((hint) => sidecarText(recorder).includes(hint)),
    4 * MINUTE,
    "the approve block",
  );
  await waitForApproveReady(recorder);
  await Bun.sleep(2 * SECOND);
  const before = doneCount(sidecarText(recorder));
  if (before) recorder.meta.doneCounts.push(before);
  mark(recorder, "approve-ready");
  session.press(sidecarPane(recorder) ?? "", "Tab");
  await Bun.sleep(900);
  session.press(sidecarPane(recorder) ?? "", "y");
  mark(recorder, "approve-pressed");
  await waitFor(() => sidecarText(recorder).includes("✓ sent:"), 30 * SECOND, "the sent confirmation");
  await waitFor(() => busy(recorder), 2 * MINUTE, `${profile.label} to pick up the answer`);
  mark(recorder, "answer-landed");
  await waitForFinish(recorder);
  mark(recorder, "steps-done");
  await Bun.sleep(4 * SECOND);
}

async function main(): Promise<void> {
  const { profile, raw, model, passEnv } = options();
  rmSync(raw, { recursive: true, force: true });
  mkdirSync(raw, { recursive: true });
  const root = mkdtempSync("/tmp/tuicraft-demo-");
  const socket = `tuicraft-${profile.id}-${process.pid}-${Date.now()}`;
  let session: TmuxSession | undefined;
  try {
    const project = stageStorefront(root);
    installSkill(project, profile);
    const bin = stageReleaseWrapper(root);
    const xdg = stageXdg(root);
    const agentEnv = stageAgentEnv(root, profile, model);
    session = startTmuxSession({
      socket,
      configFile: stageAgentTmuxConfig(root),
      cwd: project,
      cols: COLS,
      rows: ROWS,
      env: {
        PATH: `${bin}:${process.env.PATH ?? "/usr/bin:/bin"}`,
        ...xdg,
        ...agentEnv,
        TUICRAFT_MODE: MODE,
        TUICRAFT_ADAPTER: "tmux",
        COLORTERM: "truecolor",
      },
      command: agentCommand(root, profile, model, passEnv),
    });
    const meta: AgentRawMeta = {
      agent: profile.id,
      tuicraft: TUICRAFT_RELEASE,
      model,
      mode: MODE,
      cols: COLS,
      rows: ROWS,
      intervalMs: INTERVAL_MS,
      prompt: PROMPT,
      startedAt: new Date().toISOString(),
      markers: {},
      doneCounts: [],
    };
    const recorder: Recorder = { profile, session, meta, raw, sampling: true };
    saveMeta(recorder);
    write(`recording ${profile.label} on tmux socket ${socket} into ${raw}`);
    const sampler = sample(recorder);
    try {
      await drive(recorder);
    } catch (error) {
      writeFileSync(join(raw, "failure.txt"), `${String(error)}\n\n${lastScreens(recorder)}`);
      throw error;
    } finally {
      recorder.sampling = false;
      await sampler;
    }
  } finally {
    session?.kill();
    Bun.spawnSync(["tmux", "-L", socket, "kill-server"]);
    rmSync(root, { recursive: true, force: true });
  }
  write(`recorded ${raw}`);
}

if (import.meta.main) await main();
