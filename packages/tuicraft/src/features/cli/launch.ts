import { errorMessage } from "../../shared/errors.ts";
import { formatIssues, parseAppText } from "../spec/parse.ts";
import { pingSidecar, request, waitForSidecar } from "./client.ts";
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

async function ensureSidecar(session: Session, io: Io): Promise<void> {
  if ((await pingSidecar(session.socket)) !== null) return;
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
