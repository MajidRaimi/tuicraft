import { describe, expect, test } from "bun:test";
import { cellWidth } from "../../src/features/blocks/grid/width.ts";
import { FOOTER_HINT, footerLayout } from "../../src/features/sidecar/footer.tsx";

describe("sidecar footer", () => {
  test("shows the key hint when there is no status", () => {
    expect(footerLayout("", 80)).toEqual({ status: "", hint: FOOTER_HINT });
  });

  test("keeps status and hint side by side when both fit", () => {
    expect(footerLayout("delivered: Ship it.", 80)).toEqual({
      status: "delivered: Ship it.",
      hint: FOOTER_HINT,
    });
  });

  test("drops the hint and clips a long status instead of overlapping", () => {
    const status = "delivered: Approved. Implement the /health plan in server.ts now and verify it.";
    const layout = footerLayout(status, 60);
    expect(layout.hint).toBe("");
    expect(cellWidth(layout.status)).toBeLessThanOrEqual(60);
    expect(layout.status.endsWith("…")).toBe(true);
  });

  test("never exceeds the width on a very narrow pane", () => {
    const layout = footerLayout("", 10);
    expect(cellWidth(layout.hint)).toBeLessThanOrEqual(10);
  });
});
