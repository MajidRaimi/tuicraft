import { landed, settle, singleLine } from "./deliver.ts";
import type { AdapterFactory } from "./types.ts";

export const createTmuxAdapter: AdapterFactory = (exec) => ({
  name: "tmux",
  detect: (env) => Boolean(env.TMUX && env.TMUX_PANE),
  originPane: (env) => env.TMUX_PANE ?? null,
  async openSplit({ command, cwd, origin }) {
    const result = await exec("tmux", [
      "split-window",
      "-h",
      "-d",
      "-t",
      origin,
      "-c",
      cwd,
      "-l",
      "42%",
      "-P",
      "-F",
      "#{pane_id}",
      "--",
      ...command,
    ]);
    const pane = result.stdout.trim();
    if (result.code !== 0 || !pane.startsWith("%")) {
      throw new Error(`tmux could not open a split: ${result.stderr.trim()}`);
    }
    return pane;
  },
  async isAlive(pane) {
    return (await exec("tmux", ["display-message", "-p", "-t", pane, "#{pane_id}"])).code === 0;
  },
  async focus(pane) {
    await exec("tmux", ["select-pane", "-t", pane]);
  },
  async sendText(pane, text) {
    const line = singleLine(text);
    const typed = await exec("tmux", ["send-keys", "-t", pane, "-l", "--", line]);
    if (typed.code !== 0) return { sent: false, confirmed: false, detail: typed.stderr.trim() };
    await settle();
    const enter = await exec("tmux", ["send-keys", "-t", pane, "Enter"]);
    await settle();
    const screen = await exec("tmux", ["capture-pane", "-p", "-t", pane, "-S", "-60"]);
    return { sent: enter.code === 0, confirmed: landed(screen.stdout, line) };
  },
});
