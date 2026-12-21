import { SIDECAR_WIDTH_PERCENT } from "./constants.ts";
import { failureText, settle, typeAndConfirm } from "./deliver.ts";
import type { AdapterFactory, ExecResult } from "./types.ts";

const KITTY_CONFIG =
  "add `allow_remote_control socket-only`, `listen_on unix:/tmp/kitty-{kitty_pid}` and `enabled_layouts splits,stack` to kitty.conf, then restart kitty";

export const KITTY_REMOTE_CONTROL_HELP = `kitty remote control is off: ${KITTY_CONFIG}`;

export const KITTY_SOCKET_HELP = `kitty has no remote control socket (KITTY_LISTEN_ON is not set), so tuicraft would have to talk to kitty through the same terminal the agent reads: ${KITTY_CONFIG}`;

export function explainKittyFailure(result: ExecResult): string {
  const message = failureText(result);
  return /remote control/i.test(message) ? `${KITTY_REMOTE_CONTROL_HELP} (${message})` : message;
}

export function escapeKittyText(text: string): string {
  return text.replaceAll("\\", "\\\\");
}

export const createKittyAdapter: AdapterFactory = (exec, wait = settle) => {
  const kitten = (args: string[]) => exec("kitten", ["@", ...args]);
  const window = (pane: string) => `--match=id:${pane}`;
  return {
    name: "kitty",
    detect: (env) => Boolean(env.KITTY_WINDOW_ID),
    originPane: (env) => env.KITTY_WINDOW_ID ?? null,
    preflight: (env) => (env.KITTY_LISTEN_ON ? null : KITTY_SOCKET_HELP),
    async openSplit({ command, cwd, origin, label }) {
      const result = await kitten([
        "launch",
        "--type=window",
        `--match=window_id:${origin}`,
        `--next-to=id:${origin}`,
        "--location=vsplit",
        `--bias=${SIDECAR_WIDTH_PERCENT}`,
        "--keep-focus",
        `--cwd=${cwd}`,
        `--title=${label}`,
        "--",
        ...command,
      ]);
      const pane = result.stdout.trim();
      if (result.code !== 0 || !/^\d+$/.test(pane)) {
        throw new Error(`kitty could not open a split: ${explainKittyFailure(result)}`);
      }
      return pane;
    },
    async isAlive(pane) {
      return (await kitten(["ls", window(pane)])).code === 0;
    },
    async focus(pane) {
      await kitten(["focus-window", window(pane)]);
    },
    sendText: (pane, text) =>
      typeAndConfirm(
        {
          type: (line) => kitten(["send-text", window(pane), "--", escapeKittyText(line)]),
          enter: () => kitten(["send-text", window(pane), "--", "\\r"]),
          capture: () => kitten(["get-text", window(pane), "--extent=screen"]),
          explain: explainKittyFailure,
        },
        text,
        wait,
      ),
  };
};
