import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { presets } from "../../../../packages/tuicraft/src/features/themes/presets/catalog.ts";
import { parseAnsi } from "../../src/shared/terminal/ansi";
import type { CapturedFrame, ColorMode, FrameSet } from "../../src/shared/terminal/types";
import { isTrustScreen, plainText, THEME_LABEL } from "../frames/terminal-text";
import { startIncidentServer } from "./incident-server";
import { galleryStep, type Panes, type Scenario, twoFrames, type Workspace } from "./scenarios";
import {
  CaptureError,
  capturePane,
  killServer,
  paneIds,
  plainPane,
  resizePane,
  startSession,
  tmux,
  typeLine,
  waitUntil,
} from "./tmux";

const WEB = resolve(import.meta.dirname, "../..");
const REPO = resolve(WEB, "../..");
const PKG = join(REPO, "packages/tuicraft");
const FIXTURES = join(import.meta.dirname, "fixtures");
const OUT = join(WEB, "content/frames");
const MODES: ColorMode[] = ["dark", "light"];
const THEME_SHOWCASE_EXAMPLE = "plan";
const DEMO_ROOT = "/tmp/tuicraft-demo";

function demoDir(name: string): string {
  return join(DEMO_ROOT, name);
}

function resetDir(dir: string): void {
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
}

function write(text: string): void {
  process.stdout.write(`${text}\n`);
}

function themeById(id: string) {
  const theme = presets.find((preset) => preset.id === id);
  if (!theme) throw new CaptureError(`unknown theme ${id}`);
  return theme;
}

function exampleFile(name: string): string {
  return join(PKG, "examples", `${name}.yaml`);
}

function stageExample(dir: string, name: string, transform: (text: string) => string = (text) => text): void {
  mkdirSync(join(dir, "examples"), { recursive: true });
  writeFileSync(join(dir, "examples", `${name}.yaml`), transform(readFileSync(exampleFile(name), "utf8")));
}

function withTheme(theme: string): (text: string) => string {
  return (text) => text.replace(/^(title: .*)$/m, `$1\ntheme: ${theme}`);
}

function stageSampleTests(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const name of ["package.json", "cart.test.ts", "shipping.test.ts"]) {
    copyFileSync(join(FIXTURES, "sample-tests", `${name}.fixture`), join(dir, name));
  }
}

function git(cwd: string, args: string[]): void {
  const result = Bun.spawnSync(["git", ...args], { cwd });
  if (result.exitCode !== 0)
    throw new CaptureError(`git ${args.join(" ")} failed: ${result.stderr.toString()}`);
}

function stageRepoClone(dir: string): void {
  git(REPO, ["clone", "--quiet", "--no-local", REPO, dir]);
  mkdirSync(join(dir, ".tuicraft", "apps"), { recursive: true });
  copyFileSync(exampleFile("git-dashboard"), join(dir, ".tuicraft", "apps", "git-dashboard.yaml"));
  writeFileSync(join(dir, ".git", "info", "exclude"), ".tuicraft/\n");
  writeFileSync(
    join(dir, "README.md"),
    `${readFileSync(join(dir, "README.md"), "utf8")}\nSee the docs at https://tuicraft.xyz.\n`,
  );
  writeFileSync(join(dir, "NOTES.md"), "Ideas for the next release.\n");
  writeFileSync(
    join(dir, "LICENSE"),
    readFileSync(join(dir, "LICENSE"), "utf8").replace("MIT License", "MIT License "),
  );
  git(dir, ["add", "LICENSE"]);
}

function incidentTransform(workspace: Workspace): (text: string) => string {
  const base = `http://127.0.0.1:${workspace.incidentPort}`;
  return (text) =>
    text
      .replaceAll("https://api.example.com/healthz", `${base}/api/healthz`)
      .replaceAll("https://payments.example.com/healthz", `${base}/payments/healthz`)
      .replaceAll("https://www.example.com/", `${base}/`)
      .replaceAll("/var/log/checkout/error.log", join(workspace.scratch, "incident", "error.log"));
}

function stageIncidentLog(dir: string): void {
  mkdirSync(dir, { recursive: true });
  const lines = Array.from({ length: 24 }, (_, index) => {
    const second = String(10 + index).padStart(2, "0");
    const kinds = [
      `2026-12-22T09:14:${second}Z ERROR payment authorize timeout after 2400ms order=ord_${4810 + index}`,
      `2026-12-22T09:14:${second}Z ERROR POST /v1/checkout 502 upstream=payments`,
      `2026-12-22T09:14:${second}Z WARN retrying card auth attempt=2 order=ord_${4810 + index}`,
    ];
    return kinds[index % kinds.length];
  });
  writeFileSync(join(dir, "error.log"), `${lines.join("\n")}\n`);
}

function gallery(workspace: Workspace, mode: ColorMode): Scenario[] {
  const base = { mode, cols: 100, rows: 36, agentCols: 40, withAgent: false };
  const scratch = (name: string) => join(workspace.scratch, `${name}-${mode}`);
  return [
    {
      ...base,
      id: `decision-${mode}`,
      example: "decision",
      cwd: workspace.pkg,
      spec: "examples/decision.yaml",
      steps: galleryStep(1500),
    },
    {
      ...base,
      id: `git-dashboard-${mode}`,
      example: "git-dashboard",
      cwd: scratch("git-dashboard"),
      spec: "git-dashboard",
      sample: "Captured in a fresh clone of the tuicraft repository with three local edits.",
      prepare: () => stageRepoClone(scratch("git-dashboard")),
      steps: galleryStep(4500),
    },
    {
      ...base,
      id: `walkthrough-${mode}`,
      example: "walkthrough",
      cwd: workspace.pkg,
      spec: "examples/walkthrough.yaml",
      steps: galleryStep(2000),
    },
    {
      ...base,
      id: `test-watch-${mode}`,
      example: "test-watch",
      cwd: demoDir("storefront"),
      spec: "examples/test-watch.yaml",
      sample: "Runs against a small sample project with one failing test.",
      prepare: () => {
        resetDir(demoDir("storefront"));
        stageSampleTests(demoDir("storefront"));
        stageExample(demoDir("storefront"), "test-watch");
      },
      steps: galleryStep(7000),
    },
    {
      ...base,
      id: `pr-review-${mode}`,
      example: "pr-review",
      cwd: scratch("pr-review"),
      spec: "examples/pr-review.yaml",
      sample: "Sample pull request: gh is replaced by a script that prints fixed JSON.",
      prepare: () => stageExample(scratch("pr-review"), "pr-review"),
      steps: galleryStep(4000),
    },
    {
      ...base,
      id: `deploy-watch-${mode}`,
      example: "deploy-watch",
      cwd: scratch("deploy-watch"),
      spec: "examples/deploy-watch.yaml",
      sample: "Sample cluster: kubectl is replaced by a script that prints fixed JSON and log lines.",
      prepare: () => stageExample(scratch("deploy-watch"), "deploy-watch"),
      steps: twoFrames(5000, 2000),
    },
    {
      ...base,
      id: `incident-${mode}`,
      example: "incident",
      cwd: scratch("incident"),
      spec: "examples/incident.yaml",
      sample: "The health URLs point at a local stand-in server and the error log is a sample file.",
      prepare: () => {
        stageIncidentLog(join(workspace.scratch, "incident"));
        stageExample(scratch("incident"), "incident", incidentTransform(workspace));
      },
      steps: galleryStep(5500),
    },
    {
      ...base,
      id: `session-tree-${mode}`,
      example: "session-tree",
      cwd: join(workspace.pkg, "examples"),
      spec: "session-tree.yaml",
      sample: "Sample sessions: rex is replaced by a script that prints fixed JSON.",
      steps: galleryStep(5000),
    },
  ];
}

function themeShowcase(workspace: Workspace, mode: ColorMode): Scenario[] {
  return presets.map((theme) => {
    const dir = join(workspace.scratch, `theme-${theme.id}-${mode}`);
    return {
      id: `theme-${theme.id}-${mode}`,
      example: THEME_SHOWCASE_EXAMPLE,
      theme: theme.id,
      mode,
      cols: 90,
      rows: 22,
      agentCols: 40,
      withAgent: false,
      cwd: dir,
      spec: `examples/${THEME_SHOWCASE_EXAMPLE}.yaml`,
      prepare: () => stageExample(dir, THEME_SHOWCASE_EXAMPLE, withTheme(theme.id)),
      steps: galleryStep(1500),
    };
  });
}

function scenarioList(workspace: Workspace): Scenario[] {
  return MODES.flatMap((mode) => [...gallery(workspace, mode), ...themeShowcase(workspace, mode)]);
}

function sessionEnv(workspace: Workspace, scenario: Scenario): Record<string, string> {
  const home = join(workspace.scratch, "homes", scenario.id);
  for (const dir of ["config", "state", "runtime"])
    mkdirSync(join(home, dir), { recursive: true, mode: 0o700 });
  return {
    PATH: `${join(workspace.scratch, "bin")}:${join(FIXTURES, "bin")}:${process.env.PATH ?? ""}`,
    XDG_CONFIG_HOME: join(home, "config"),
    XDG_STATE_HOME: join(home, "state"),
    XDG_RUNTIME_DIR: join(home, "runtime"),
    TUICRAFT_MODE: scenario.mode,
    TUICRAFT_ADAPTER: "tmux",
    COLORTERM: "truecolor",
    PS1: "$ ",
  };
}

function validate(ansi: string, id: string): string {
  try {
    parseAnsi(ansi);
  } catch (error) {
    throw new CaptureError(`${id}: ${error instanceof Error ? error.message : String(error)}`);
  }
  return ansi;
}

type SidecarState = "armed" | "below-fold" | "app" | "waiting";

const TRUST_ARM_MARGIN_MS = 1200;

function sidecarState(text: string): SidecarState {
  if (text.includes("Keys unlock in a moment")) return "waiting";
  if (text.includes("allow and run")) return "armed";
  if (text.includes('Allow "')) return "below-fold";
  if (text.includes("Waiting for an app")) return "waiting";
  return text.split("\n").filter((line) => line.trim() !== "").length > 4 ? "app" : "waiting";
}

function paneWidth(pane: string): number {
  return Number(tmux(["display-message", "-p", "-t", pane, "#{pane_width}"]).trim());
}

async function openSidecar(scenario: Scenario, agent: string): Promise<Panes> {
  typeLine(agent, "clear");
  await Bun.sleep(200);
  typeLine(agent, `tuicraft open ${scenario.spec}`);
  await waitUntil(() => paneIds().length > 1, 15_000, `${scenario.id} sidecar pane`).catch(
    (error: unknown) => {
      throw new CaptureError(`${String(error)}\n${plainPane(agent)}`);
    },
  );
  const sidecar = paneIds().find((pane) => pane !== agent) ?? "";
  resizePane(sidecar, scenario.cols);
  const width = paneWidth(sidecar);
  if (width !== scenario.cols)
    throw new CaptureError(`${scenario.id}: sidecar is ${width} columns, expected ${scenario.cols}`);
  await waitUntil(
    () => sidecarState(plainPane(sidecar)) !== "waiting",
    15_000,
    `${scenario.id} armed trust screen or app`,
  ).catch((error: unknown) => {
    throw new CaptureError(`${String(error)}\n${plainPane(sidecar)}`);
  });
  if (sidecarState(plainPane(sidecar)) === "below-fold") await Bun.sleep(TRUST_ARM_MARGIN_MS);
  return { agent, sidecar };
}

function assertFrames(scenario: Scenario, frames: CapturedFrame[]): void {
  frames.forEach((frame, index) => {
    const step = scenario.steps[index];
    const panes = [frame.sidecar, frame.agent ?? ""];
    const text = panes.map(plainText).join("\n");
    const label = THEME_LABEL.exec(text);
    if (label) throw new CaptureError(`${scenario.id} frame ${index}: theme label "${label[0]}" in frame`);
    const trust = isTrustScreen(frame.sidecar);
    if (trust && !step?.trust)
      throw new CaptureError(`${scenario.id} frame ${index}: unexpected trust screen`);
    if (step?.expect && !plainText(frame.sidecar).includes(step.expect))
      throw new CaptureError(`${scenario.id} frame ${index}: expected "${step.expect}" in the sidecar`);
    if (step?.trust && !plainText(frame.sidecar).includes("allow and run"))
      throw new CaptureError(`${scenario.id} frame ${index}: expected the armed trust screen`);
  });
}

async function runScenario(scenario: Scenario, workspace: Workspace): Promise<FrameSet> {
  scenario.prepare?.();
  const agent = startSession({
    cwd: scenario.cwd,
    cols: scenario.agentCols + 1 + scenario.cols,
    rows: scenario.rows,
    env: sessionEnv(workspace, scenario),
  });
  const panes = await openSidecar(scenario, agent);
  const frames: CapturedFrame[] = [];
  for (const step of scenario.steps) {
    await step.action?.(panes);
    await Bun.sleep(step.settle);
    frames.push({
      caption: step.caption,
      hold: step.hold,
      sidecar: validate(capturePane(panes.sidecar), scenario.id),
      ...(scenario.withAgent ? { agent: validate(capturePane(panes.agent), scenario.id) } : {}),
    });
  }
  killServer();
  assertFrames(scenario, frames);
  const theme = themeById(scenario.theme ?? "neutral");
  const tokens = theme[scenario.mode];
  return {
    id: scenario.id,
    example: scenario.example,
    theme: theme.id,
    themeName: theme.name,
    mode: scenario.mode,
    cols: scenario.cols,
    rows: scenario.rows,
    ...(scenario.withAgent ? { agentCols: scenario.agentCols } : {}),
    command: `tuicraft open ${scenario.spec}`,
    background: tokens.background,
    foreground: tokens.text,
    border: tokens.border,
    ...(scenario.sample ? { sample: scenario.sample } : {}),
    capturedAt: new Date().toISOString(),
    frames,
  };
}

function makeWorkspace(incidentPort: number): Workspace {
  const scratch = mkdtempSync(join(tmpdir(), "tuicraft-web-capture-"));
  mkdirSync(join(scratch, "bin"), { recursive: true });
  const shim = join(scratch, "bin", "tuicraft");
  writeFileSync(shim, `#!/bin/sh\nexec bun "${join(PKG, "src/cli.ts")}" "$@"\n`);
  chmodSync(shim, 0o755);
  return { repo: REPO, pkg: PKG, scratch, incidentPort };
}

async function main(): Promise<void> {
  const filters = process.argv.slice(2);
  const server = startIncidentServer();
  const workspace = makeWorkspace(server.port);
  mkdirSync(OUT, { recursive: true });
  const selected = scenarioList(workspace).filter(
    (scenario) => filters.length === 0 || filters.some((filter) => scenario.id.startsWith(filter)),
  );
  try {
    for (const scenario of selected) {
      write(`capturing ${scenario.id}`);
      const set = await runScenario(scenario, workspace);
      writeFileSync(join(OUT, `${set.id}.json`), `${JSON.stringify(set, null, 2)}\n`);
    }
  } finally {
    killServer();
    server.stop(true);
    rmSync(workspace.scratch, { recursive: true, force: true });
    rmSync(DEMO_ROOT, { recursive: true, force: true });
  }
  write(`captured ${selected.length} frame sets into ${OUT}`);
}

await main();
