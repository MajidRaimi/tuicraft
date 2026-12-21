import { errorCode, errorMessage } from "../../../shared/errors.ts";
import { request } from "../client.ts";
import { CliError, type CommandRun, type Io } from "../io.ts";
import { requireSession } from "../launch.ts";

const NO_SIDECAR_CODES = new Set(["ENOENT", "ECONNREFUSED"]);

function parseValue(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text.replace(/\n$/, "");
  }
}

function describeConnectionError(error: unknown): string {
  const code = errorCode(error);
  return code && NO_SIDECAR_CODES.has(code)
    ? "no tuicraft sidecar is open for this session; open an app first with `tuicraft open`"
    : `could not reach the sidecar: ${errorMessage(error)}`;
}

async function readValueText(raw: string | undefined, io: Io): Promise<string> {
  if (raw !== undefined && raw !== "-") return raw;
  if (io.stdinIsTty) throw new CliError("give the value as an argument or pipe JSON on stdin with `-`");
  return io.readStdin();
}

export const pushCommand: CommandRun = async (args, io) => {
  const [source, raw] = args[0] === "--" ? args.slice(1) : args;
  if (!source) {
    throw new CliError("tell me which source to update, for example `tuicraft push steps '[...]'`");
  }
  const value = parseValue(await readValueText(raw, io));
  const session = requireSession(io);
  const response = await request(session.socket, { type: "push", source, value }).catch((error: unknown) => {
    throw new CliError(describeConnectionError(error));
  });
  if (!response.ok) throw new CliError(response.error);
  io.out(response.detail);
  return 0;
};
