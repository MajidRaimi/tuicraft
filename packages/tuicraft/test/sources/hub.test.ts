import { describe, expect, test } from "bun:test";
import { builtinDrivers, createSourceHub, type DriverTable } from "../../src/features/sources/hub.ts";
import type { SourceContext, SourceState } from "../../src/features/sources/types.ts";
import { sandboxRoot, waitFor } from "../helpers/sandbox.ts";

function controllableDrivers() {
  const contexts = new Map<string, SourceContext>();
  let stopped = 0;
  const drivers: DriverTable = {
    ...builtinDrivers,
    cmd: (spec, context) => {
      contexts.set(spec.cmd, context);
      return () => {
        stopped++;
      };
    },
  };
  return { drivers, contexts, stopped: () => stopped };
}

describe("source hub", () => {
  test("starts push sources ready with their initial value and accepts pushes", () => {
    const hub = createSourceHub({ steps: { push: [{ title: "a" }] } }, sandboxRoot);
    expect(hub.get("steps")).toMatchObject({ status: "ready", value: [{ title: "a" }] });
    const seen: SourceState[] = [];
    const unsubscribe = hub.subscribe("steps", (state) => seen.push(state));
    expect(hub.push("steps", [{ title: "b" }])).toBe(true);
    unsubscribe();
    expect(hub.push("steps", [])).toBe(true);
    expect(seen.map((state) => state.value)).toEqual([[{ title: "b" }]]);
    expect(hub.get("steps")?.value).toEqual([]);
  });

  test("refuses pushes to sources that are not push sources or do not exist", () => {
    const { drivers } = controllableDrivers();
    const hub = createSourceHub({ clock: { cmd: "date" } }, sandboxRoot, drivers);
    expect(hub.push("clock", "x")).toBe(false);
    expect(hub.push("missing", "x")).toBe(false);
  });

  test("moves driver sources from loading to ready and keeps the last value on errors", () => {
    const { drivers, contexts } = controllableDrivers();
    const hub = createSourceHub({ ci: { cmd: "gh run list" } }, sandboxRoot, drivers);
    expect(hub.get("ci")?.status).toBe("loading");
    const context = contexts.get("gh run list");
    context?.emit(["green"]);
    expect(hub.get("ci")).toMatchObject({ status: "ready", value: ["green"] });
    context?.fail("network down");
    expect(hub.get("ci")).toMatchObject({ status: "error", value: ["green"], error: "network down" });
    expect(context?.cwd).toBe(sandboxRoot);
  });

  test("stops every driver once", () => {
    const { drivers, stopped } = controllableDrivers();
    const hub = createSourceHub({ a: { cmd: "a" }, b: { cmd: "b" }, c: { push: 1 } }, sandboxRoot, drivers);
    hub.stop();
    hub.stop();
    expect(stopped()).toBe(2);
  });

  test("turns a driver that throws on start into an error state", () => {
    const drivers: DriverTable = {
      ...builtinDrivers,
      cmd: () => {
        throw new Error("cannot spawn");
      },
    };
    const hub = createSourceHub({ a: { cmd: "a" } }, sandboxRoot, drivers);
    expect(hub.get("a")).toMatchObject({ status: "error", error: "cannot spawn" });
  });

  test("runs real cmd sources through the built-in driver", async () => {
    const hub = createSourceHub({ greeting: { cmd: 'printf \'{"hello":"world"}\'' } }, sandboxRoot);
    await waitFor(() => hub.get("greeting")?.status === "ready", 3_000, "cmd source");
    expect(hub.get("greeting")?.value).toEqual({ hello: "world" });
    hub.stop();
  });
});
