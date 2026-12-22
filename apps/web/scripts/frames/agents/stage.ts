import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { stagePrivateDir } from "../hero/project";
import { RecordError } from "../hero/session";
import type { AgentId, AgentProfile } from "./profiles";

export const TUICRAFT_RELEASE = "tuicraft@0.1.0";
const SKILL_SOURCE = "MajidRaimi/tuicraft";
const SKILL_FILE = join(".agents", "skills", "tuicraft", "SKILL.md");
const PRIVATE_FILE_MODE = 0o600;

interface OpenCodeConfig {
  provider?: Record<string, unknown>;
}

export function stageReleaseWrapper(root: string): string {
  const bin = join(root, "bin");
  mkdirSync(bin, { recursive: true });
  const wrapper = join(bin, "tuicraft");
  writeFileSync(wrapper, `#!/bin/sh\nexec bunx ${TUICRAFT_RELEASE} "$@"\n`);
  chmodSync(wrapper, 0o755);
  return bin;
}

export function stageAgentTmuxConfig(root: string): string {
  const file = join(root, "tmux.conf");
  writeFileSync(
    file,
    [
      "set -g default-terminal tmux-256color",
      "set -g status off",
      "set -g focus-events on",
      "set -g extended-keys on",
      "set -g history-limit 5000",
      "set -as terminal-features ',*:RGB'",
      "",
    ].join("\n"),
  );
  return file;
}

export function installSkill(project: string, profile: AgentProfile): void {
  const result = Bun.spawnSync(
    ["npx", "-y", "skills", "add", SKILL_SOURCE, "-a", profile.skillsAgent, "-y"],
    {
      cwd: project,
      env: { ...process.env, CI: "1" },
    },
  );
  if (result.exitCode !== 0 || !existsSync(join(project, SKILL_FILE)))
    throw new RecordError(`skills add failed: ${result.stderr.toString()}${result.stdout.toString()}`);
}

function copyPrivate(from: string, to: string): void {
  copyFileSync(from, to);
  chmodSync(to, PRIVATE_FILE_MODE);
}

function stageOpenCode(root: string, model: string): Record<string, string> {
  const xdg = join(root, "xdg");
  const configDir = stagePrivateDir(join(xdg, "config"), "opencode");
  const source = JSON.parse(
    readFileSync(join(homedir(), ".config", "opencode", "opencode.json"), "utf8"),
  ) as OpenCodeConfig;
  const config = {
    $schema: "https://opencode.ai/config.json",
    provider: source.provider ?? {},
    model,
    autoupdate: false,
  };
  const file = join(configDir, "opencode.json");
  writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);
  chmodSync(file, PRIVATE_FILE_MODE);
  return {
    XDG_DATA_HOME: stagePrivateDir(xdg, "data"),
    XDG_CACHE_HOME: stagePrivateDir(xdg, "cache"),
  };
}

function stagePi(root: string): Record<string, string> {
  const agentDir = stagePrivateDir(root, "pi-agent");
  const real = join(homedir(), ".pi", "agent");
  for (const name of ["auth.json", "models.json", "models-store.json"])
    if (existsSync(join(real, name))) copyPrivate(join(real, name), join(agentDir, name));
  const settings = JSON.parse(readFileSync(join(real, "settings.json"), "utf8")) as Record<string, unknown>;
  const file = join(agentDir, "settings.json");
  writeFileSync(file, `${JSON.stringify({ ...settings, quietStartup: true }, null, 2)}\n`);
  chmodSync(file, PRIVATE_FILE_MODE);
  return { PI_CODING_AGENT_DIR: agentDir };
}

const AGENT_STAGERS: Readonly<Record<AgentId, (root: string, model: string) => Record<string, string>>> = {
  opencode: stageOpenCode,
  pi: stagePi,
};

export function stageAgentEnv(root: string, profile: AgentProfile, model: string): Record<string, string> {
  return AGENT_STAGERS[profile.id](root, model);
}

function shellQuote(value: string): string {
  return `'${value.replaceAll("'", `'\\''`)}'`;
}

function stagePassedEnv(root: string, names: readonly string[]): string {
  const lines = names.map((name) => {
    const value = process.env[name];
    if (value === undefined) throw new RecordError(`--pass-env names ${name}, which is not set`);
    return `export ${name}=${shellQuote(value)}`;
  });
  const file = join(root, "agent-env.sh");
  writeFileSync(file, `${lines.join("\n")}\n`, { mode: PRIVATE_FILE_MODE });
  return file;
}

export function agentCommand(
  root: string,
  profile: AgentProfile,
  model: string,
  passEnv: readonly string[],
): string[] {
  const style = profile.appendSystemPrompt ? ["--append-system-prompt", profile.appendSystemPrompt] : [];
  const command =
    profile.id === "pi"
      ? [profile.binary, ...profile.args, ...style, "--model", model]
      : [profile.binary, ...profile.args];
  if (passEnv.length === 0) return command;
  const envFile = stagePassedEnv(root, passEnv);
  return ["sh", "-c", '. "$0" && exec "$@"', envFile, ...command];
}
