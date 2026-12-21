import { SIDECAR_WIDTH_PERCENT } from "./constants.ts";
import { failureText, settle, typeAndConfirm } from "./deliver.ts";
import type { AdapterFactory } from "./types.ts";

export const createRexAdapter: AdapterFactory = (exec, wait = settle) => {
  const rex = (args: string[]) => exec("rex", args);
  return {
    name: "rex",
    detect: (env) => Boolean(env.REX_BLOCK),
    originPane: (env) => env.REX_BLOCK ?? null,
    async openSplit({ command, cwd, origin, label }) {
      const result = await rex([
        "split",
        "-s",
        origin,
        "-b",
        origin,
        "--split=right",
        "--ratio",
        String(SIDECAR_WIDTH_PERCENT),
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
        throw new Error(`rex could not open a split: ${failureText(result)}`);
      }
      return pane;
    },
    async isAlive(pane) {
      return (await rex(["block", "inspect", "-s", pane, pane])).code === 0;
    },
    async focus(pane) {
      await rex(["focus", "-s", pane, pane]);
    },
    sendText: (pane, text) =>
      typeAndConfirm(
        {
          type: (line) => rex(["send", "-s", pane, "-b", pane, "--", line]),
          enter: () => rex(["send-key", "-s", pane, "-b", pane, "Enter"]),
          capture: () => rex(["capture", "-s", pane, "-b", pane, "--trim"]),
        },
        text,
        wait,
      ),
  };
};
