import { afterAll, describe, expect, test } from "bun:test";
import { httpDriver } from "../../src/features/sources/drivers/http.ts";
import { sandboxRoot, waitFor } from "../helpers/sandbox.ts";
import { sourceProbe } from "../helpers/source-probe.ts";

let healthy = true;
let hits = 0;
let lastAuthorization: string | null = null;

const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  async fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === "/slow") {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return new Response("late");
    }
    hits++;
    lastAuthorization = request.headers.get("authorization");
    if (!healthy) return new Response("down", { status: 503, statusText: "Service Unavailable" });
    if (path === "/text") return new Response("plain words\n");
    return Response.json({ hits });
  },
});

afterAll(() => server.stop(true));

const url = (path: string) => `http://127.0.0.1:${server.port}${path}`;

describe("http driver", () => {
  test("fetches JSON with the configured headers", async () => {
    const probe = sourceProbe(sandboxRoot);
    const stop = httpDriver({ http: url("/json"), headers: { Authorization: "Bearer t" } }, probe.context);
    await waitFor(() => probe.events.length > 0, 3_000, "http response");
    stop();
    expect(probe.values()[0]).toMatchObject({ hits: expect.any(Number) });
    expect(lastAuthorization).toBe("Bearer t");
  });

  test("polls on an interval and keeps reporting errors while the server is down", async () => {
    healthy = true;
    const probe = sourceProbe(sandboxRoot);
    const stop = httpDriver({ http: url("/json"), every: "20ms" }, probe.context);
    await waitFor(() => probe.values().length >= 2, 3_000, "two polls");
    healthy = false;
    await waitFor(() => probe.errors().length >= 1, 3_000, "error while down");
    healthy = true;
    await waitFor(() => probe.last()?.kind === "emit", 3_000, "recovery");
    stop();
    expect(probe.errors()[0]).toBe("HTTP 503 Service Unavailable");
  });

  test("parses text bodies when asked", async () => {
    const probe = sourceProbe(sandboxRoot);
    const stop = httpDriver({ http: url("/text"), parse: "text" }, probe.context);
    await waitFor(() => probe.events.length > 0, 3_000, "text response");
    stop();
    expect(probe.values()).toEqual(["plain words"]);
  });

  test("gives up after the timeout", async () => {
    const probe = sourceProbe(sandboxRoot);
    const stop = httpDriver({ http: url("/slow"), timeout: "50ms" }, probe.context);
    await waitFor(() => probe.events.length > 0, 3_000, "timeout");
    stop();
    expect(probe.errors()).toEqual(["no answer within 50ms"]);
  });

  test("reports connection failures", async () => {
    const probe = sourceProbe(sandboxRoot);
    const stop = httpDriver({ http: "http://127.0.0.1:1/nothing" }, probe.context);
    await waitFor(() => probe.events.length > 0, 3_000, "connection error");
    stop();
    expect(probe.errors()).toHaveLength(1);
  });

  test("stops polling and ignores answers after stop", async () => {
    const probe = sourceProbe(sandboxRoot);
    const stop = httpDriver({ http: url("/slow"), every: "10ms" }, probe.context);
    stop();
    await new Promise((resolve) => setTimeout(resolve, 600));
    expect(probe.events).toEqual([]);
  });
});
