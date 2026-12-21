import { errorMessage } from "../../shared/errors.ts";
import { CliError, type CommandRun, type Io } from "./io.ts";
import { VERSION } from "./version.ts";

export interface CommandEntry {
  name: string;
  usage: string;
  summary: string;
  details: string[];
  hidden?: boolean;
  load: () => Promise<CommandRun>;
}

export const COMMANDS: readonly CommandEntry[] = [
  {
    name: "open",
    usage: "tuicraft open <app.yaml | name>",
    summary: "open an app in the sidecar next to this session",
    details: [
      "Opens (or reuses) the sidecar pane for this agent session and shows the app as a tab.",
      "A name is looked up as a path, then in .tuicraft/apps/, then in ~/.config/tuicraft/apps/,",
      "trying .yaml, .yml and .json. Apps that run commands ask for approval once in the sidecar.",
      "",
      "Examples:",
      "  tuicraft open plan",
      "  tuicraft open ./examples/plan.yaml",
    ],
    load: async () => (await import("./commands/open.ts")).openCommand,
  },
  {
    name: "show",
    usage: "tuicraft show [file | -] [--name <tab>]",
    summary: "open a one-off app from a file or stdin",
    details: [
      "Reads an app spec from a file, or from stdin when the argument is - or missing.",
      "--name sets the tab name; showing the same name again replaces that tab.",
      "",
      "Examples:",
      "  tuicraft show summary.yaml",
      "  tuicraft show - --name summary < summary.yaml",
    ],
    load: async () => (await import("./commands/show.ts")).showCommand,
  },
  {
    name: "push",
    usage: "tuicraft push <source> <json | ->",
    summary: "update a push source in every open app",
    details: [
      "Sends a new value to every open app that declares <source> with `push:`.",
      "The value is parsed as JSON; anything else is sent as plain text. Use - to read stdin.",
      "",
      "Examples:",
      `  tuicraft push steps '[{"title":"Migrate sessions","status":"done"}]'`,
      "  git log --oneline -5 | tuicraft push log -",
    ],
    load: async () => (await import("./commands/push.ts")).pushCommand,
  },
  {
    name: "new",
    usage: "tuicraft new <name> [--global] [--force]",
    summary: "scaffold an app spec in .tuicraft/apps",
    details: [
      "Writes a starter app to .tuicraft/apps/<name>.yaml, or to ~/.config/tuicraft/apps with --global.",
      "--force overwrites an existing file.",
    ],
    load: async () => (await import("./commands/new.ts")).newCommand,
  },
  {
    name: "list",
    usage: "tuicraft list [--json]",
    summary: "list project and global apps with their titles",
    details: ["Shows every app in .tuicraft/apps and ~/.config/tuicraft/apps and whether it is valid."],
    load: async () => (await import("./commands/list.ts")).listCommand,
  },
  {
    name: "themes",
    usage: "tuicraft themes",
    summary: "list themes with light and dark swatches",
    details: ["Prints every theme preset. Use one in an app with `theme: <id>`."],
    load: async () => (await import("./commands/themes.ts")).themesCommand,
  },
  {
    name: "doctor",
    usage: "tuicraft doctor",
    summary: "check runtime, terminal, sidecar and renderer",
    details: [
      "Reports the runtime, the detected terminal adapter and origin pane, the sidecar socket and",
      "whether a sidecar answers on it, and whether the OpenTUI native renderer is installed.",
      "Exits with 1 when something would stop `tuicraft open` from working.",
    ],
    load: async () => (await import("./commands/doctor.ts")).doctorCommand,
  },
  {
    name: "sidecar",
    usage: "tuicraft sidecar --key <key> --adapter <name> --origin <pane>",
    summary: "run the sidecar pane (started by open)",
    details: ["Internal: `tuicraft open` starts this in a new pane."],
    hidden: true,
    load: async () => (await import("./commands/sidecar.ts")).sidecarCommand,
  },
];

const HELP_FLAGS = new Set(["--help", "-h"]);
const VERSION_FLAGS = new Set(["--version", "-v", "version"]);

function findCommand(name: string): CommandEntry | undefined {
  return COMMANDS.find((command) => command.name === name);
}

export function generalHelp(): string {
  const visible = COMMANDS.filter((command) => !command.hidden);
  const width = Math.max(...visible.map((command) => command.name.length));
  return [
    `tuicraft ${VERSION}`,
    "Build any live terminal app and open it next to your agent session.",
    "",
    "Usage: tuicraft <command> [options]",
    "",
    "Commands:",
    ...visible.map((command) => `  ${command.name.padEnd(width)}  ${command.summary}`),
    "",
    "Run `tuicraft help <command>` for details, `tuicraft --version` for the version.",
  ].join("\n");
}

export function commandHelp(command: CommandEntry): string {
  return [`Usage: ${command.usage}`, "", ...command.details].join("\n");
}

function help(topic: string | undefined, io: Io): number {
  if (!topic) {
    io.out(generalHelp());
    return 0;
  }
  const command = findCommand(topic);
  if (!command) {
    io.err(`tuicraft: no command named "${topic}"; run \`tuicraft help\``);
    return 1;
  }
  io.out(commandHelp(command));
  return 0;
}

async function runCommand(command: CommandEntry, args: string[], io: Io): Promise<number> {
  try {
    const run = await command.load();
    return await run(args, io);
  } catch (error) {
    io.err(`tuicraft ${command.name}: ${errorMessage(error)}`);
    if (error instanceof CliError) io.err(`usage: ${command.usage}`);
    return 1;
  }
}

export async function runCli(argv: string[], io: Io): Promise<number> {
  const [name, ...args] = argv;
  if (name === undefined || HELP_FLAGS.has(name)) return help(undefined, io);
  if (name === "help") return help(args[0], io);
  if (VERSION_FLAGS.has(name)) {
    io.out(VERSION);
    return 0;
  }
  const command = findCommand(name);
  if (!command) {
    io.err(`tuicraft: unknown command "${name}"; run \`tuicraft help\` to see the commands`);
    return 1;
  }
  if (args.some((arg) => HELP_FLAGS.has(arg))) return help(name, io);
  return runCommand(command, args, io);
}
