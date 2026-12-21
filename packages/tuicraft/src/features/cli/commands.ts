import { basename, extname } from "node:path";
import { exec } from "../../shared/exec.ts";
import { formatIssues, parseAppText } from "../spec/parse.ts";
import { request, waitForSidecar } from "./client.ts";
import { findApp } from "./find-app.ts";
import { currentSession, NO_SESSION, type Session } from "./session.ts";

export interface Io {
  out: (line: string) => void;
  err: (line: string) => void;
  env: NodeJS.ProcessEnv;
  cwd: string;
  readStdin: () => Promise<string>;
  self: string[];
}

async function ensureSidecar(session: Session, io: Io): Promise<boolean> {
  try {
    const pong = await request(session.socket, { type: "ping" }, 800);
    if (pong.ok) return true;
  } catch {
    io.err("opening the tuicraft sidecar next to this session...");
  }
  await session.adapter.openSplit({
    command: [
      ...io.self,
      "sidecar",
      "--key",
      session.key,
      "--adapter",
      session.adapter.name,
      "--origin",
      session.origin,
    ],
    cwd: io.cwd,
    origin: session.origin,
    label: "tuicraft",
  });
  return waitForSidecar(session.socket);
}

async function openText(text: string, name: string, io: Io): Promise<number> {
  const parsed = parseAppText(text);
  if (!parsed.ok) {
    io.err(`this app is not valid:\n${formatIssues(parsed.issues)}`);
    return 1;
  }
  const session = currentSession(io.env, exec);
  if (!session) {
    io.err(NO_SESSION);
    return 1;
  }
  if (!(await ensureSidecar(session, io))) {
    io.err("the sidecar did not start; run `tuicraft doctor` to see why");
    return 1;
  }
  const response = await request(session.socket, { type: "open", name, app: parsed.app, cwd: io.cwd });
  if (!response.ok) {
    io.err(response.error);
    return 1;
  }
  io.out(response.detail);
  return 0;
}

export async function openCommand(args: string[], io: Io): Promise<number> {
  const ref = args[0];
  if (!ref) {
    io.err("usage: tuicraft open <app.yaml | name>");
    return 1;
  }
  const found = findApp(ref, io.cwd);
  if (!found) {
    io.err(`no app found for "${ref}" (looked in ., .tuicraft/apps and ~/.config/tuicraft/apps)`);
    return 1;
  }
  return openText(found.text, basename(found.path, extname(found.path)), io);
}

export async function showCommand(args: string[], io: Io): Promise<number> {
  const name = args[0] ?? "show";
  return openText(await io.readStdin(), name, io);
}

export async function pushCommand(args: string[], io: Io): Promise<number> {
  const [source, raw] = args;
  if (!source) {
    io.err("usage: tuicraft push <source> <json | ->");
    return 1;
  }
  const text = raw === undefined || raw === "-" ? await io.readStdin() : raw;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    value = text;
  }
  const session = currentSession(io.env, exec);
  if (!session) {
    io.err(NO_SESSION);
    return 1;
  }
  try {
    const response = await request(session.socket, { type: "push", source, value });
    if (!response.ok) {
      io.err(response.error);
      return 1;
    }
    io.out(response.detail);
    return 0;
  } catch {
    io.err("no tuicraft sidecar is open for this session; open an app first with `tuicraft open`");
    return 1;
  }
}
