import { CAPTURE_SCROLLBACK_LINES, SIDECAR_WIDTH_PERCENT } from "./constants.ts";
import { failureText, settle, typeAndConfirm } from "./deliver.ts";
import type { AdapterFactory } from "./types.ts";

function listsPane(json: string, pane: string): boolean {
  try {
    const entries: unknown = JSON.parse(json);
    return (
      Array.isArray(entries) &&
      entries.some(
        (entry: unknown) =>
          typeof entry === "object" && entry !== null && "pane_id" in entry && String(entry.pane_id) === pane,
      )
    );
  } catch {
    return false;
  }
}

export const createWeztermAdapter: AdapterFactory = (exec, wait = settle) => {
  const cli = (args: string[]) => exec("wezterm", ["cli", ...args]);
  return {
    name: "wezterm",
    detect: (env) => Boolean(env.WEZTERM_PANE),
    originPane: (env) => env.WEZTERM_PANE ?? null,
    async openSplit({ command, cwd, origin }) {
      const result = await cli([
        "split-pane",
        "--pane-id",
        origin,
        "--right",
        "--percent",
        String(SIDECAR_WIDTH_PERCENT),
        "--cwd",
        cwd,
        "--",
        ...command,
      ]);
      const pane = result.stdout.trim();
      if (result.code !== 0 || !/^\d+$/.test(pane)) {
        throw new Error(`wezterm could not open a split: ${failureText(result)}`);
      }
      await cli(["activate-pane", "--pane-id", origin]);
      return pane;
    },
    async isAlive(pane) {
      const result = await cli(["list", "--format", "json"]);
      return result.code === 0 && listsPane(result.stdout, pane);
    },
    async focus(pane) {
      await cli(["activate-pane", "--pane-id", pane]);
    },
    sendText: (pane, text) =>
      typeAndConfirm(
        {
          type: (line) => cli(["send-text", "--pane-id", pane, "--no-paste", "--", line]),
          enter: () => cli(["send-text", "--pane-id", pane, "--no-paste", "--", "\r"]),
          capture: () => cli(["get-text", "--pane-id", pane, `--start-line=-${CAPTURE_SCROLLBACK_LINES}`]),
        },
        text,
        wait,
      ),
  };
};
