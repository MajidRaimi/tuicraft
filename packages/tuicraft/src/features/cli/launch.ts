import { errorMessage } from "../../shared/errors.ts";
import { acquireLock, releaseLock } from "../../shared/lock-file.ts";
import { formatIssues, parseAppText } from "../spec/parse.ts";
import { pingSidecar, request, STARTUP_TIMEOUT_MS, waitForSidecar } from "./client.ts";
import { CliError, type Io } from "./io.ts";
import { findSession, type Session } from "./session.ts";

function sidecarCommand(session: Session, io: Io): string[] {
  return [
    ...io.self,
    "sidecar",
    "--key",
    session.key,
    "--adapter",
    session.adapter.name,
    "--origin",
    session.origin,
  ];
}

const LOCK_WAIT_MS = 250;
const LOCK_TIMEOUT_MS = STARTUP_TIMEOUT_MS * 2;

export function sidecarLockPath(socket: string): string {
  return `${socket}.lock`;
}

async function openSidecar(session: Session, io: Io): Promise<void> {
  io.err("opening the tuicraft sidecar next to this session...");
  try {
    await session.adapter.openSplit({
      command: sidecarCommand(session, io),
      cwd: io.cwd,
      origin: session.origin,
      label: "tuicraft",
    });
  } catch (error) {
    throw new CliError(errorMessage(error));
  }
  if (!(await waitForSidecar(session.socket))) {
    throw new CliError("the sidecar did not start; run `tuicraft doctor` to see why");
  }
}

async function openWhileLocked(session: Session, io: Io, lock: string): Promise<void> {
  try {
    if ((await pingSidecar(session.socket)) === null) await openSidecar(session, io);
  } finally {
    releaseLock(lock);
  }
}

export async function ensureSidecar(session: Session, io: Io): Promise<void> {
  if ((await pingSidecar(session.socket)) !== null) return;
  const lock = sidecarLockPath(session.socket);
  const deadline = Date.now() + LOCK_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (acquireLock(lock)) return openWhileLocked(session, io, lock);
    if (await waitForSidecar(session.socket, LOCK_WAIT_MS)) return;
  }
  throw new CliError("another tuicraft is still opening the sidecar; try again in a moment");
}

export function requireSession(io: Io): Session {
  const lookup = findSession(io.env, io.exec);
  if (!lookup.ok) throw new CliError(lookup.reason);
  return lookup.session;
}

export async function openAppText(text: string, name: string, io: Io): Promise<number> {
  const parsed = parseAppText(text);
  if (!parsed.ok) throw new CliError(`this app is not valid:\n${formatIssues(parsed.issues)}`);
  const session = requireSession(io);
  await ensureSidecar(session, io);
  const response = await request(session.socket, { type: "open", name, app: parsed.app, cwd: io.cwd });
  if (!response.ok) throw new CliError(response.error);
  io.out(response.detail);
  return 0;
}
