import { parseCommandArgs } from "../args.ts";
import { pingSidecar } from "../client.ts";
import type { CommandRun, Io } from "../io.ts";
import { findNativeRenderer } from "../native.ts";
import { findSession, ORIGIN_VARIABLES } from "../session.ts";
import { MINIMUM_RUNTIMES, VERSION } from "../version.ts";

type CheckStatus = "ok" | "warn" | "fail" | "info";

interface Check {
  status: CheckStatus;
  label: string;
  detail: string;
}

export function compareVersions(left: string, right: string): number {
  const a = left.split(".").map((part) => Number.parseInt(part, 10) || 0);
  const b = right.split(".").map((part) => Number.parseInt(part, 10) || 0);
  for (let index = 0; index < Math.max(a.length, b.length); index++) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return Math.sign(difference);
  }
  return 0;
}

function runtimeCheck(): Check {
  const bun = process.versions.bun;
  const runtime = bun ? "bun" : "node";
  const version = bun ?? process.versions.node;
  const minimum = MINIMUM_RUNTIMES[runtime];
  const ok = compareVersions(version, minimum) >= 0;
  const platform = `${process.platform} ${process.arch}`;
  return {
    status: ok ? "ok" : "fail",
    label: "runtime",
    detail: ok
      ? `${runtime} ${version} on ${platform}`
      : `${runtime} ${version} on ${platform}; tuicraft needs ${runtime} ${minimum} or newer`,
  };
}

async function sidecarDetail(socket: string): Promise<string> {
  const answer = await pingSidecar(socket);
  return answer === null
    ? `not running; the first \`tuicraft open\` starts it (socket ${socket})`
    : `answering (${answer}) on ${socket}`;
}

async function sessionChecks(io: Io): Promise<Check[]> {
  const lookup = findSession(io.env, io.exec);
  if (!lookup.ok) return [{ status: "fail", label: "adapter", detail: lookup.reason }];
  const { adapter, origin, socket } = lookup.session;
  const via = io.env.TUICRAFT_ADAPTER
    ? "forced by TUICRAFT_ADAPTER"
    : `detected from ${ORIGIN_VARIABLES[adapter.name]}`;
  return [
    { status: "ok", label: "adapter", detail: `${adapter.name} (${via})` },
    { status: "ok", label: "origin", detail: `pane ${origin}, where answers are typed` },
    { status: "info", label: "sidecar", detail: await sidecarDetail(socket) },
  ];
}

function rendererCheck(env: NodeJS.ProcessEnv): Check {
  const native = findNativeRenderer(env);
  if (native.path) return { status: "ok", label: "renderer", detail: `${native.name} at ${native.path}` };
  return {
    status: "fail",
    label: "renderer",
    detail: `${native.name} is missing; reinstall tuicraft so the OpenTUI build for ${process.platform}-${process.arch} is installed`,
  };
}

function terminalCheck(env: NodeJS.ProcessEnv): Check {
  const names = ["TERM", "TERM_PROGRAM", "COLORTERM", "COLORFGBG"] as const;
  const detail = names.map((name) => `${name}=${env[name] ?? "unset"}`).join(" ");
  return { status: "info", label: "terminal", detail };
}

function formatCheck(check: Check): string {
  return `  ${check.status.padEnd(4)}  ${check.label.padEnd(8)}  ${check.detail}`;
}

export const doctorCommand: CommandRun = async (args, io) => {
  parseCommandArgs(args, {});
  const checks = [runtimeCheck(), ...(await sessionChecks(io)), rendererCheck(io.env), terminalCheck(io.env)];
  io.out(`tuicraft ${VERSION}`);
  for (const check of checks) io.out(formatCheck(check));
  const failed = checks.filter((check) => check.status === "fail").length;
  io.out(failed ? `${failed} problem${failed === 1 ? "" : "s"} found` : "ready");
  return failed ? 1 : 0;
};
