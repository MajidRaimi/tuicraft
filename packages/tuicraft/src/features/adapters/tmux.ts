import { CAPTURE_SCROLLBACK_LINES, SIDECAR_WIDTH_PERCENT } from "./constants.ts";
import { failureText, settle, typeAndConfirm } from "./deliver.ts";
import type { AdapterFactory } from "./types.ts";

export const createTmuxAdapter: AdapterFactory = (exec, wait = settle) => {
  const tmux = (args: string[]) => exec("tmux", args);
  return {
    name: "tmux",
    detect: (env) => Boolean(env.TMUX && env.TMUX_PANE),
    originPane: (env) => env.TMUX_PANE ?? null,
    async openSplit({ command, cwd, origin }) {
      const result = await tmux([
        "split-window",
        "-h",
        "-d",
        "-t",
        origin,
        "-c",
        cwd,
        "-l",
        `${SIDECAR_WIDTH_PERCENT}%`,
        "-P",
        "-F",
        "#{pane_id}",
        "--",
        ...command,
      ]);
      const pane = result.stdout.trim();
      if (result.code !== 0 || !pane.startsWith("%")) {
        throw new Error(`tmux could not open a split: ${failureText(result)}`);
      }
      return pane;
    },
    async isAlive(pane) {
      return (await tmux(["display-message", "-p", "-t", pane, "#{pane_id}"])).code === 0;
    },
    async focus(pane) {
      await tmux(["select-pane", "-t", pane]);
    },
    sendText: (pane, text) =>
      typeAndConfirm(
        {
          type: (line) => tmux(["send-keys", "-t", pane, "-l", "--", line]),
          enter: () => tmux(["send-keys", "-t", pane, "Enter"]),
          capture: () => tmux(["capture-pane", "-p", "-t", pane, "-S", `-${CAPTURE_SCROLLBACK_LINES}`]),
        },
        text,
        wait,
      ),
  };
};
