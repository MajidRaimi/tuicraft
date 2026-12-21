import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { runCli } from "../../src/features/cli/router.ts";
import { NO_SESSION, sessionKey } from "../../src/features/cli/session.ts";
import { VERSION } from "../../src/features/cli/version.ts";
import { parseAppText } from "../../src/features/spec/parse.ts";
import { globalAppsDir, socketPath } from "../../src/shared/paths.ts";
import { fakeExec } from "../helpers/fake-exec.ts";
import { fakeIo } from "../helpers/fake-io.ts";
import { sandboxEnv, tempDir } from "../helpers/sandbox.ts";
import { type RunningSidecar, startSidecarServer } from "../helpers/sidecar.ts";

const PLAN = `title: Plan
sources:
  steps: { push: [] }
layout:
  - steps: { bind: steps }
`;

const tmuxEnv = (pane: string) => ({ TMUX: "/tmp/tmux-test,1,0", TMUX_PANE: pane });

async function run(argv: string[], options: Parameters<typeof fakeIo>[0]) {
  const harness = fakeIo(options);
  const code = await runCli(argv, harness.io);
  return { code, ...harness };
}

describe("help and version", () => {
  test("prints the command list with no arguments", async () => {
    const { code, output } = await run([], { cwd: tempDir("cli") });
    expect(code).toBe(0);
    for (const name of ["open", "show", "push", "new", "list", "themes", "doctor"]) {
      expect(output()).toContain(`  ${name}`);
    }
    expect(output()).not.toContain("  sidecar");
  });

  test("prints help for one command", async () => {
    const viaHelp = await run(["help", "push"], { cwd: tempDir("cli") });
    const viaFlag = await run(["push", "--help"], { cwd: tempDir("cli") });
    expect(viaHelp.output()).toStartWith("Usage: tuicraft push <source> <json | ->");
    expect(viaFlag.output()).toBe(viaHelp.output());
  });

  test("prints the package version", async () => {
    const { code, output } = await run(["--version"], { cwd: tempDir("cli") });
    expect(code).toBe(0);
    expect(output()).toBe(VERSION);
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+/);
  });

  test("rejects unknown commands and help topics", async () => {
    expect((await run(["deploy"], { cwd: tempDir("cli") })).errors()).toContain('unknown command "deploy"');
    expect((await run(["help", "deploy"], { cwd: tempDir("cli") })).code).toBe(1);
  });

  test("reports unknown flags with the usage line", async () => {
    const { code, errors } = await run(["list", "--yaml"], { cwd: tempDir("cli") });
    expect(code).toBe(1);
    expect(errors()).toContain("usage: tuicraft list [--json]");
  });
});

describe("new", () => {
  test("scaffolds a valid starter app in the project", async () => {
    const cwd = tempDir("new");
    const { code, output } = await run(["new", "deploy-watch"], { cwd });
    const path = join(cwd, ".tuicraft", "apps", "deploy-watch.yaml");
    expect(code).toBe(0);
    expect(output()).toContain("created .tuicraft/apps/deploy-watch.yaml");
    expect(parseAppText(readFileSync(path, "utf8")).ok).toBe(true);
  });

  test("refuses to overwrite unless forced", async () => {
    const cwd = tempDir("new");
    await run(["new", "plan"], { cwd });
    const path = join(cwd, ".tuicraft", "apps", "plan.yaml");
    writeFileSync(path, "edited");
    const again = await run(["new", "plan"], { cwd });
    expect(again.code).toBe(1);
    expect(again.errors()).toContain("pass --force to overwrite it");
    expect(readFileSync(path, "utf8")).toBe("edited");
    expect((await run(["new", "plan", "--force"], { cwd })).code).toBe(0);
    expect(readFileSync(path, "utf8")).not.toBe("edited");
  });

  test("writes global apps into the config folder", async () => {
    const { code } = await run(["new", "global-one", "--global"], { cwd: tempDir("new") });
    expect(code).toBe(0);
    expect(existsSync(join(globalAppsDir(sandboxEnv()), "global-one.yaml"))).toBe(true);
  });

  test("rejects names that are not file-safe", async () => {
    const { code, errors } = await run(["new", "../escape"], { cwd: tempDir("new") });
    expect(code).toBe(1);
    expect(errors()).toContain("is not a valid app name");
  });
});

describe("list", () => {
  test("shows project apps with titles and validation problems", async () => {
    const cwd = tempDir("list");
    const apps = join(cwd, ".tuicraft", "apps");
    mkdirSync(apps, { recursive: true });
    writeFileSync(join(apps, "plan.yaml"), PLAN);
    writeFileSync(join(apps, "broken.yml"), "title: Broken\nlayout: []\n");
    writeFileSync(join(apps, "notes.txt"), "ignored");
    const { code, output } = await run(["list"], { cwd });
    expect(code).toBe(0);
    expect(output()).toContain("plan    ok    Plan");
    expect(output()).toContain("broken  error 1 problem, first: layout: an app needs at least one block");
    expect(output()).not.toContain("notes");
  });

  test("prints JSON for agents", async () => {
    const cwd = tempDir("list");
    mkdirSync(join(cwd, ".tuicraft", "apps"), { recursive: true });
    writeFileSync(join(cwd, ".tuicraft", "apps", "plan.yaml"), PLAN);
    const { output } = await run(["list", "--json"], { cwd });
    const entries = JSON.parse(output()) as Array<{ scope: string; name: string; valid: boolean }>;
    expect(entries.filter((entry) => entry.scope === "project")).toEqual([
      expect.objectContaining({ name: "plan", title: "Plan", valid: true }),
    ]);
  });
});

describe("themes", () => {
  test("lists the theme presets", async () => {
    const { code, output } = await run(["themes"], { cwd: tempDir("themes") });
    expect(code).toBe(0);
    expect(output()).toContain("neutral");
  });
});

describe("open, show and push", () => {
  const pane = "%77";
  let sidecar: RunningSidecar;

  beforeAll(async () => {
    sidecar = await startSidecarServer(socketPath(sessionKey("tmux", pane), sandboxEnv()));
  });

  afterAll(() => sidecar.close());

  test("open finds an app by name and sends it to the running sidecar", async () => {
    const cwd = tempDir("open");
    mkdirSync(join(cwd, ".tuicraft", "apps"), { recursive: true });
    writeFileSync(join(cwd, ".tuicraft", "apps", "plan.yaml"), PLAN);
    const { exec, calls } = fakeExec();
    const { code, output } = await run(["open", "plan"], { cwd, env: tmuxEnv(pane), exec });
    expect(code).toBe(0);
    expect(output()).toBe('opened "Plan"');
    expect(calls).toEqual([]);
    expect(sidecar.store.getState().apps.map((app) => app.name)).toContain("plan");
  });

  test("push updates the source in the open app", async () => {
    const value = '[{"title":"Ship","status":"done"}]';
    const { code, output } = await run(["push", "steps", value], {
      cwd: tempDir("push"),
      env: tmuxEnv(pane),
    });
    expect(code).toBe(0);
    expect(output()).toBe("updated steps in 1 app");
  });

  test("push reads the value from stdin with -", async () => {
    const { code } = await run(["push", "steps", "-"], {
      cwd: tempDir("push"),
      env: tmuxEnv(pane),
      stdin: '[{"title":"From stdin","status":"active"}]\n',
    });
    expect(code).toBe(0);
    const plan = sidecar.store.getState().apps.find((app) => app.name === "plan");
    expect(plan?.hub?.get("steps")?.value).toEqual([{ title: "From stdin", status: "active" }]);
  });

  test("push explains unknown sources", async () => {
    const { code, errors } = await run(["push", "nope", "1"], { cwd: tempDir("push"), env: tmuxEnv(pane) });
    expect(code).toBe(1);
    expect(errors()).toContain('no open app has a push source named "nope"');
  });

  test("show opens a spec from stdin under the given name", async () => {
    const { code } = await run(["show", "-", "--name", "summary"], {
      cwd: tempDir("show"),
      env: tmuxEnv(pane),
      stdin: PLAN,
    });
    expect(code).toBe(0);
    expect(sidecar.store.getState().apps.map((app) => app.name)).toContain("summary");
  });

  test("show accepts a file and a bare name with stdin", async () => {
    const cwd = tempDir("show");
    writeFileSync(join(cwd, "one-off.yaml"), PLAN);
    expect((await run(["show", "one-off.yaml"], { cwd, env: tmuxEnv(pane) })).code).toBe(0);
    expect((await run(["show", "legacy"], { cwd, env: tmuxEnv(pane), stdin: PLAN })).code).toBe(0);
    const names = sidecar.store.getState().apps.map((app) => app.name);
    expect(names).toContain("one-off");
    expect(names).toContain("legacy");
  });

  test("show will not wait on an interactive stdin", async () => {
    const { code, errors } = await run(["show"], { cwd: tempDir("show"), env: tmuxEnv(pane) });
    expect(code).toBe(1);
    expect(errors()).toContain("pipe an app spec on stdin");
  });
});

describe("open errors", () => {
  test("needs an app reference", async () => {
    const { code, errors } = await run(["open"], { cwd: tempDir("open") });
    expect(code).toBe(1);
    expect(errors()).toContain("usage: tuicraft open <app.yaml | name>");
  });

  test("explains where it looked for a missing app", async () => {
    const { errors } = await run(["open", "nope"], { cwd: tempDir("open"), env: tmuxEnv("%1") });
    expect(errors()).toContain('no app found for "nope"');
  });

  test("lists every problem in an invalid app before touching the terminal", async () => {
    const cwd = tempDir("open");
    writeFileSync(join(cwd, "bad.yaml"), "title: Bad\nlayout:\n  - chart: {}\n");
    const { exec, calls } = fakeExec();
    const { code, errors } = await run(["open", "bad.yaml"], { cwd, env: tmuxEnv("%1"), exec });
    expect(code).toBe(1);
    expect(errors()).toContain('layout[0]: unknown block "chart"');
    expect(calls).toEqual([]);
  });

  test("says which terminals are supported outside a multiplexer", async () => {
    const cwd = tempDir("open");
    writeFileSync(join(cwd, "plan.yaml"), PLAN);
    const { errors } = await run(["open", "plan.yaml"], { cwd });
    expect(errors()).toContain(NO_SESSION);
  });

  test("explains the kitty setup it needs before opening anything", async () => {
    const cwd = tempDir("open");
    writeFileSync(join(cwd, "plan.yaml"), PLAN);
    const { exec, calls } = fakeExec();
    const { errors } = await run(["open", "plan.yaml"], { cwd, env: { KITTY_WINDOW_ID: "2" }, exec });
    expect(errors()).toContain("KITTY_LISTEN_ON is not set");
    expect(calls).toEqual([]);
  });

  test("rejects an unknown TUICRAFT_ADAPTER", async () => {
    const cwd = tempDir("open");
    writeFileSync(join(cwd, "plan.yaml"), PLAN);
    const { errors } = await run(["open", "plan.yaml"], { cwd, env: { TUICRAFT_ADAPTER: "screen" } });
    expect(errors()).toContain('TUICRAFT_ADAPTER="screen" is not an adapter');
  });

  test("passes on the terminal's error when the split fails", async () => {
    const cwd = tempDir("open");
    writeFileSync(join(cwd, "plan.yaml"), PLAN);
    const { exec, calls } = fakeExec(() => ({ code: 1, stderr: "no space for new pane" }));
    const { code, errors } = await run(["open", "plan.yaml"], { cwd, env: tmuxEnv("%404"), exec });
    expect(code).toBe(1);
    expect(errors()).toContain("tmux could not open a split: no space for new pane");
    expect(calls[0]?.args).toContain("sidecar");
  });

  test("push without a sidecar says how to open one", async () => {
    const { errors } = await run(["push", "steps", "[]"], { cwd: tempDir("push"), env: tmuxEnv("%405") });
    expect(errors()).toContain("no tuicraft sidecar is open for this session");
  });
});

describe("doctor", () => {
  test("reports the adapter, origin pane and socket inside a multiplexer", async () => {
    const { output } = await run(["doctor"], { cwd: tempDir("doctor"), env: tmuxEnv("%5") });
    expect(output()).toContain(`tuicraft ${VERSION}`);
    expect(output()).toContain("adapter   tmux (detected from TMUX_PANE)");
    expect(output()).toContain("origin    pane %5");
    expect(output()).toContain("sidecar   not running");
    expect(output()).toContain("renderer  @opentui/core-");
  });

  test("fails outside a supported terminal", async () => {
    const { code, output } = await run(["doctor"], { cwd: tempDir("doctor") });
    expect(code).toBe(1);
    expect(output()).toContain(NO_SESSION);
    expect(output()).toContain("1 problem found");
  });
});

describe("session keys", () => {
  test("keep short keys readable and hash long ones to fit socket paths", () => {
    expect(sessionKey("tmux", "%3")).toBe("tmux--3");
    const long = sessionKey("rex", "block:01a299d2-1d1e-7377-871d-0f2161e5750e");
    expect(long.length).toBeLessThanOrEqual(40);
    expect(long).toStartWith("rex-block-");
    expect(sessionKey("rex", "block:01a299d2-1d1e-7377-871d-0f2161e5750f")).not.toBe(long);
  });
});
