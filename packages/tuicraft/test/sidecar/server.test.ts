import { describe, expect, test } from "bun:test";
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { request } from "../../src/features/cli/client.ts";
import { listen } from "../../src/features/sidecar/server.ts";
import { createSidecarStore } from "../../src/features/sidecar/store.ts";
import { tempDir } from "../helpers/sandbox.ts";
import { startSidecarServer } from "../helpers/sidecar.ts";

describe("sidecar socket ownership", () => {
  test("a second sidecar leaves a live socket alone and exits quietly", async () => {
    const socket = join(tempDir("own"), "s.sock");
    const first = await startSidecarServer(socket);
    expect(await listen(socket, createSidecarStore())).toBeNull();
    expect(existsSync(socket)).toBe(true);
    expect(await request(socket, { type: "ping" })).toMatchObject({ ok: true });
    await first.close();
  });

  test("a stale socket file with nobody listening is replaced", async () => {
    const socket = join(tempDir("own"), "s.sock");
    writeFileSync(socket, "");
    const sidecar = await startSidecarServer(socket);
    expect(await request(socket, { type: "ping" })).toMatchObject({ ok: true });
    await sidecar.close();
  });
});
