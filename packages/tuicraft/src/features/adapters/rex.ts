import { landed, settle, singleLine } from "./deliver.ts";
import type { AdapterFactory } from "./types.ts";

export const createRexAdapter: AdapterFactory = (exec) => ({
  name: "rex",
  detect: (env) => Boolean(env.REX_BLOCK),
  originPane: (env) => env.REX_BLOCK ?? null,
  async openSplit({ command, cwd, origin, label }) {
    const result = await exec("rex", [
      "split",
      "-s",
      origin,
      "-b",
      origin,
      "--split=right",
      "--ratio",
      "42",
      "--label",
      label,
      "--focus=false",
      "--cwd",
      cwd,
      "--",
      ...command,
    ]);
    const pane = result.stdout.trim().split("\n").pop() ?? "";
    if (result.code !== 0 || !pane.startsWith("block:")) {
      throw new Error(`rex could not open a split: ${result.stderr.trim() || result.stdout.trim()}`);
    }
    return pane;
  },
  async isAlive(pane) {
    return (await exec("rex", ["block", "inspect", "-s", pane, pane])).code === 0;
  },
  async focus(pane) {
    await exec("rex", ["focus", "-s", pane, pane]);
  },
  async sendText(pane, text) {
    const line = singleLine(text);
    const typed = await exec("rex", ["send", "-s", pane, "-b", pane, "--", line]);
    if (typed.code !== 0) return { sent: false, confirmed: false, detail: typed.stderr.trim() };
    await settle();
    const enter = await exec("rex", ["send-key", "-s", pane, "-b", pane, "Enter"]);
    await settle();
    const screen = await exec("rex", ["capture", "-s", pane, "-b", pane, "--trim"]);
    return { sent: enter.code === 0, confirmed: landed(screen.stdout, line) };
  },
});
