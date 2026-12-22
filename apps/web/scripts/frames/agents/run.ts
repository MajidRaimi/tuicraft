import { rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

const HERE = import.meta.dirname;

class FramesError extends Error {
  override name = "FramesError";
}

function step(args: string[]): void {
  const result = Bun.spawnSync(["bun", ...args], { stdout: "inherit", stderr: "inherit" });
  if (result.exitCode !== 0) throw new FramesError(`bun ${args.join(" ")} exited with ${result.exitCode}`);
}

const { values } = parseArgs({
  options: {
    agent: { type: "string" },
    model: { type: "string" },
    "pass-env": { type: "string", default: "" },
  },
});
if (!values.agent || !values.model)
  throw new FramesError("pass --agent <opencode|pi> and --model <provider/model>");
const raw = join(tmpdir(), `tuicraft-agent-raw-${values.agent}`);
step([
  join(HERE, "record.ts"),
  "--agent",
  values.agent,
  "--model",
  values.model,
  "--pass-env",
  values["pass-env"] ?? "",
  "--raw",
  raw,
]);
step([join(HERE, "build.ts"), "--raw", raw]);
rmSync(raw, { recursive: true, force: true });
