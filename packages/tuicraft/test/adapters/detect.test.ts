import { describe, expect, test } from "bun:test";
import { landed, singleLine } from "../../src/features/adapters/deliver.ts";
import { adapterByName, detectAdapter } from "../../src/features/adapters/detect.ts";
import { ADAPTER_NAMES } from "../../src/features/adapters/types.ts";
import { fakeExec } from "../helpers/fake-exec.ts";

const { exec } = fakeExec();
const tmux = { TMUX: "/tmp/tmux-1/default,1,0", TMUX_PANE: "%1" };
const zellij = { ZELLIJ: "0", ZELLIJ_PANE_ID: "2" };
const rex = { REX_BLOCK: "block:1" };
const wezterm = { WEZTERM_PANE: "3" };
const kitty = { KITTY_WINDOW_ID: "4" };

describe("adapter detection", () => {
  test("prefers the innermost multiplexer: tmux, zellij, rex, wezterm, kitty", () => {
    expect(detectAdapter({ ...kitty, ...wezterm, ...rex, ...zellij, ...tmux }, exec)?.name).toBe("tmux");
    expect(detectAdapter({ ...kitty, ...wezterm, ...rex, ...zellij }, exec)?.name).toBe("zellij");
    expect(detectAdapter({ ...kitty, ...wezterm, ...rex }, exec)?.name).toBe("rex");
    expect(detectAdapter({ ...kitty, ...wezterm }, exec)?.name).toBe("wezterm");
    expect(detectAdapter({ ...kitty }, exec)?.name).toBe("kitty");
    expect(detectAdapter({}, exec)).toBeNull();
  });

  test("TUICRAFT_ADAPTER overrides detection", () => {
    expect(detectAdapter({ ...tmux, TUICRAFT_ADAPTER: "kitty" }, exec)?.name).toBe("kitty");
    expect(detectAdapter({ ...tmux, TUICRAFT_ADAPTER: "screen" }, exec)).toBeNull();
  });

  test("builds every adapter by name", () => {
    for (const name of ADAPTER_NAMES) expect(adapterByName(name, exec)?.name).toBe(name);
    expect(adapterByName("screen", exec)).toBeNull();
  });
});

describe("delivery helpers", () => {
  test("joins multi-line answers into one line", () => {
    expect(singleLine("  ship\n  phase 2 \n")).toBe("ship phase 2");
  });

  test("finds typed text on a screen even when the terminal wraps it", () => {
    expect(landed("> approved phase\n 2 go", "approved phase 2 go")).toBe(true);
    expect(landed("nothing here", "approved")).toBe(false);
    expect(landed("anything", "   ")).toBe(false);
  });
});
