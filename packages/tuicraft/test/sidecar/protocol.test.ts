import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { connect } from "node:net";
import { join } from "node:path";
import { request, waitForSidecar } from "../../src/features/cli/client.ts";
import { encode, lines } from "../../src/features/sidecar/protocol.ts";
import { parseApp } from "../../src/features/spec/parse.ts";
import type { AppSpec } from "../../src/features/spec/schema.ts";
import { tempDir } from "../helpers/sandbox.ts";
import { type RunningSidecar, startSidecarServer } from "../helpers/sidecar.ts";

function planApp(): AppSpec {
  const result = parseApp({
    title: "Plan",
    sources: { steps: { push: [] } },
    layout: [{ steps: { bind: "steps" } }],
  });
  if (!result.ok) throw new Error("invalid test app");
  return result.app;
}

function rawExchange(socket: string, payload: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const client = connect(socket);
    client.on("connect", () => client.write(payload));
    client.on(
      "data",
      lines((line) => {
        client.end();
        resolve(line);
      }),
    );
    client.on("error", reject);
  });
}

let sidecar: RunningSidecar;
let socket: string;

beforeAll(async () => {
  socket = join(tempDir("sock"), "s.sock");
  sidecar = await startSidecarServer(socket);
});

afterAll(() => sidecar.close());

describe("sidecar socket protocol", () => {
  test("answers ping with the number of open apps", async () => {
    expect(await request(socket, { type: "ping" })).toMatchObject({ ok: true, detail: "0 apps open" });
    expect(await waitForSidecar(socket, 1_000)).toBe(true);
  });

  test("opens an app, then updates its push source", async () => {
    const opened = await request(socket, { type: "open", name: "plan", app: planApp(), cwd: "/work" });
    expect(opened).toMatchObject({ ok: true, detail: 'opened "Plan"' });
    const state = sidecar.store.getState();
    expect(state.apps.map((app) => app.name)).toEqual(["plan"]);
    expect(state.apps[0]?.trust.approved).toBe(true);

    const steps = [{ title: "Migrate sessions", status: "done" }];
    expect(await request(socket, { type: "push", source: "steps", value: steps })).toMatchObject({
      ok: true,
      detail: "updated steps in 1 app",
    });
    expect(sidecar.store.getState().apps[0]?.hub?.get("steps")?.value).toEqual(steps);
  });

  test("reopening an app with the same name replaces its tab", async () => {
    await request(socket, { type: "open", name: "plan", app: planApp(), cwd: "/work" });
    expect(sidecar.store.getState().apps).toHaveLength(1);
    expect(await request(socket, { type: "ping" })).toMatchObject({ detail: "1 app open" });
  });

  test("rejects pushes to sources no open app declares", async () => {
    expect(await request(socket, { type: "push", source: "nope", value: 1 })).toMatchObject({
      ok: false,
      error: 'no open app has a push source named "nope"',
    });
  });

  test("answers malformed lines with an error instead of dropping the connection", async () => {
    const reply = JSON.parse(await rawExchange(socket, "{not json\n")) as { ok: boolean };
    expect(reply.ok).toBe(false);
  });

  test("handles several requests on one connection, split across chunks", async () => {
    const replies: string[] = [];
    await new Promise<void>((resolve, reject) => {
      const client = connect(socket);
      const payload = encode({ id: "a", type: "ping" }) + encode({ id: "b", type: "ping" });
      client.on("connect", () => {
        client.write(payload.slice(0, 7));
        setTimeout(() => client.write(payload.slice(7)), 20);
      });
      client.on(
        "data",
        lines((line) => {
          replies.push(line);
          if (replies.length === 2) {
            client.end();
            resolve();
          }
        }),
      );
      client.on("error", reject);
    });
    expect(replies.map((line) => (JSON.parse(line) as { id: string }).id)).toEqual(["a", "b"]);
  });

  test("the client fails fast when nothing listens on the socket", async () => {
    const missing = join(tempDir("sock"), "none.sock");
    await expect(request(missing, { type: "ping" }, 500)).rejects.toThrow();
    expect(await waitForSidecar(missing, 300)).toBe(false);
  });
});
