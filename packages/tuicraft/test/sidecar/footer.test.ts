import { describe, expect, test } from "bun:test";
import { cellWidth } from "../../src/features/blocks/grid/width.ts";
import { footerHint, footerLayout, KEY_HINT, SWITCH_HINT } from "../../src/features/sidecar/footer.tsx";

describe("sidecar footer", () => {
  test("a single app shows only the key hint", () => {
    expect(footerHint(1, 0)).toBe(KEY_HINT);
    expect(footerHint(0, 0)).toBe(KEY_HINT);
  });

  test("several apps show the position and how to switch", () => {
    expect(footerHint(3, 1)).toBe(`2/3 ${SWITCH_HINT} · ${KEY_HINT}`);
  });

  test("shows the key hint when there is no status", () => {
    expect(footerLayout("", KEY_HINT, 80)).toEqual({ status: "", hint: KEY_HINT });
  });

  test("keeps status and hint side by side when both fit", () => {
    expect(footerLayout("delivered: Ship it.", KEY_HINT, 80)).toEqual({
      status: "delivered: Ship it.",
      hint: KEY_HINT,
    });
  });

  test("drops the hint and clips a long status instead of overlapping", () => {
    const status = "delivered: Approved. Implement the /health plan in server.ts now and verify it.";
    const layout = footerLayout(status, footerHint(2, 0), 60);
    expect(layout.hint).toBe("");
    expect(cellWidth(layout.status)).toBeLessThanOrEqual(60);
    expect(layout.status.endsWith("…")).toBe(true);
  });

  test("never exceeds the width on a very narrow pane", () => {
    const layout = footerLayout("", footerHint(4, 3), 10);
    expect(cellWidth(layout.hint)).toBeLessThanOrEqual(10);
  });
});
