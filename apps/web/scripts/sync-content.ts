import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  CONTAINER_TYPES,
  LEAF_TYPES,
  SOURCE_KINDS,
  TWO_WAY_TYPES,
} from "../../../packages/tuicraft/src/features/spec/schema.ts";
import { presets } from "../../../packages/tuicraft/src/features/themes/presets/catalog.ts";

const WEB = resolve(import.meta.dirname, "..");
const CLI = resolve(WEB, "../../packages/tuicraft/src/cli.ts");

interface CliCommand {
  name: string;
  summary: string;
}

function readCommands(): CliCommand[] {
  const result = Bun.spawnSync(["bun", CLI, "--help"]);
  if (result.exitCode !== 0) throw new Error(`tuicraft --help failed: ${result.stderr.toString()}`);
  const lines = result.stdout.toString().split("\n");
  const start = lines.findIndex((line) => line.trim() === "Commands:");
  const commands: CliCommand[] = [];
  for (const line of lines.slice(start + 1)) {
    const match = /^\s{2}(\S+)\s{2,}(.+)$/.exec(line);
    if (!match) break;
    commands.push({ name: match[1] ?? "", summary: match[2] ?? "" });
  }
  if (commands.length === 0) throw new Error("could not read commands from tuicraft --help");
  return commands;
}

const catalog = {
  themes: presets.map(({ id, name, description, light, dark }) => ({ id, name, description, light, dark })),
  blocks: [...LEAF_TYPES],
  containers: [...CONTAINER_TYPES],
  twoWay: [...TWO_WAY_TYPES],
  sources: [...SOURCE_KINDS],
  commands: readCommands(),
};

mkdirSync(join(WEB, "content"), { recursive: true });
writeFileSync(join(WEB, "content/catalog.json"), `${JSON.stringify(catalog, null, 2)}\n`);
process.stdout.write(
  `synced ${catalog.themes.length} themes, ${catalog.blocks.length} blocks, ${catalog.commands.length} commands\n`,
);
