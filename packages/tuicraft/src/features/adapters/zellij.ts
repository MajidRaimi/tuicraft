import { failureText, settle, typeAndConfirm } from "./deliver.ts";
import type { AdapterFactory, ExecResult } from "./types.ts";

export const ZELLIJ_UPGRADE_HELP =
  "zellij 0.44 or newer is needed to type into the agent pane by id (check `zellij --version`); tuicraft never types into whichever pane happens to be focused";

export function zellijPaneId(pane: string): string {
  return /^\d+$/.test(pane) ? `terminal_${pane}` : pane;
}

const UNKNOWN_FLAG = /unexpected argument|wasn't expected|unrecognized|unknown (argument|option)/i;

export function explainZellijFailure(result: ExecResult): string {
  const message = failureText(result);
  return UNKNOWN_FLAG.test(message) || message.includes("--pane-id")
    ? `${ZELLIJ_UPGRADE_HELP} (${message})`
    : message;
}

function rejectedFlag(result: ExecResult): boolean {
  return result.code !== 0 && UNKNOWN_FLAG.test(failureText(result));
}

function listsPane(table: string, pane: string): boolean {
  return table.split("\n").some((line) => line.trim().split(/\s+/)[0] === pane);
}

export const createZellijAdapter: AdapterFactory = (exec, wait = settle) => {
  const action = (args: string[]) => exec("zellij", ["action", ...args]);
  return {
    name: "zellij",
    detect: (env) => Boolean(env.ZELLIJ_PANE_ID),
    originPane: (env) => env.ZELLIJ_PANE_ID ?? null,
    async openSplit({ command, cwd, origin, label }) {
      const newPane = ["new-pane", "--direction", "right", "--cwd", cwd, "--name", label];
      const unfocused = await action([...newPane, "--no-focus", "--", ...command]);
      const result = rejectedFlag(unfocused) ? await action([...newPane, "--", ...command]) : unfocused;
      if (result.code !== 0) throw new Error(`zellij could not open a split: ${failureText(result)}`);
      if (result !== unfocused) await action(["focus-pane-id", zellijPaneId(origin)]);
      return result.stdout.trim() || "unknown";
    },
    async isAlive(pane) {
      const result = await action(["list-panes"]);
      return result.code === 0 && listsPane(result.stdout, zellijPaneId(pane));
    },
    async focus(pane) {
      await action(["focus-pane-id", zellijPaneId(pane)]);
    },
    sendText(pane, text) {
      const target = zellijPaneId(pane);
      return typeAndConfirm(
        {
          type: (line) => action(["write-chars", "--pane-id", target, "--", line]),
          enter: () => action(["send-keys", "--pane-id", target, "Enter"]),
          capture: () => action(["dump-screen", "--pane-id", target]),
          explain: explainZellijFailure,
        },
        text,
        wait,
      );
    },
  };
};
