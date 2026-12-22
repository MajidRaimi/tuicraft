import { chmodSync, cpSync, mkdirSync, readdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { RecordError } from "./session";

const FIXTURE_SUFFIX = ".fixture";
const FIXTURES = join(import.meta.dirname, "fixtures", "storefront");

function renameFixtures(dir: string): void {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) renameFixtures(path);
    else if (entry.name.endsWith(FIXTURE_SUFFIX)) renameSync(path, path.slice(0, -FIXTURE_SUFFIX.length));
  }
}

function git(cwd: string, args: string[]): void {
  const result = Bun.spawnSync(
    [
      "git",
      "-c",
      "user.name=storefront",
      "-c",
      "user.email=dev@storefront.test",
      "-c",
      "commit.gpgsign=false",
      "-c",
      "init.defaultBranch=main",
      ...args,
    ],
    { cwd, env: { PATH: process.env.PATH ?? "/usr/bin:/bin", HOME: cwd, GIT_CONFIG_NOSYSTEM: "1" } },
  );
  if (result.exitCode !== 0)
    throw new RecordError(`git ${args.join(" ")} failed: ${result.stderr.toString()}`);
}

export function stageStorefront(root: string): string {
  const project = join(root, "storefront");
  cpSync(FIXTURES, project, { recursive: true });
  renameFixtures(project);
  git(project, ["init", "--quiet"]);
  git(project, ["add", "."]);
  git(project, ["commit", "--quiet", "-m", "Cart totals with flat shipping"]);
  return project;
}

export function stageCliWrapper(root: string, cli: string): string {
  const bin = join(root, "bin");
  mkdirSync(bin, { recursive: true });
  const wrapper = join(bin, "tuicraft");
  writeFileSync(wrapper, `#!/bin/sh\nexec bun "${cli}" "$@"\n`);
  chmodSync(wrapper, 0o755);
  return bin;
}

export function stageClaudeEnv(root: string, bin: string): string {
  const file = join(root, "claude-env.sh");
  writeFileSync(file, `export PATH="${bin}:$PATH"\n`);
  return file;
}

export function stagePrivateDir(root: string, name: string): string {
  const path = join(root, name);
  mkdirSync(path, { recursive: true, mode: 0o700 });
  return path;
}

export function stageXdg(root: string): Record<string, string> {
  const dirs = { XDG_CONFIG_HOME: "config", XDG_STATE_HOME: "state", XDG_RUNTIME_DIR: "runtime" };
  return Object.fromEntries(
    Object.entries(dirs).map(([key, name]) => [key, stagePrivateDir(join(root, "xdg"), name)]),
  );
}

export function stageTmuxConfig(root: string): string {
  const file = join(root, "tmux.conf");
  writeFileSync(
    file,
    [
      "set -g default-terminal tmux-256color",
      "set -g status off",
      "set -g focus-events on",
      "set -g history-limit 5000",
      "set -as terminal-features ',*:RGB'",
      "",
    ].join("\n"),
  );
  return file;
}
