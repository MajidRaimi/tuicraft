import { afterEach, describe, expect, test } from "bun:test";
import { existsSync, utimesSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createTmuxAdapter } from "../../src/features/adapters/tmux.ts";
import { ensureSidecar, sidecarLockPath } from "../../src/features/cli/launch.ts";
import type { Session } from "../../src/features/cli/session.ts";
import { acquireLock, LOCK_STALE_MS, releaseLock } from "../../src/shared/lock-file.ts";
import { fakeExec, noWait } from "../helpers/fake-exec.ts";
import { fakeIo } from "../helpers/fake-io.ts";
import { tempDir } from "../helpers/sandbox.ts";
import { type RunningSidecar, startSidecarServer } from "../helpers/sidecar.ts";

const SIDECAR_BOOT_MS = 120;
const CONCURRENT_STARTS = 6;
const DEAD_PID = 2_147_483_000;
const RACERS = 6;
const RACE_DELAY_MS = 700;
const LOCK_RACER = join(import.meta.dir, "..", "helpers", "lock-racer.ts");

const running: RunningSidecar[] = [];

afterEach(async () => {
  await Promise.all(running.splice(0).map((sidecar) => sidecar.close()));
});

function splittingSession() {
  const socket = join(tempDir("launch"), "s.sock");
  const { exec, calls } = fakeExec((call) => {
    if (call.args[0] !== "split-window") return undefined;
    setTimeout(() => {
      void startSidecarServer(socket).then((sidecar) => running.push(sidecar));
    }, SIDECAR_BOOT_MS);
    return { stdout: "%9\n" };
  });
  const session: Session = { adapter: createTmuxAdapter(exec, noWait), origin: "%1", key: "k", socket };
  const splits = () => calls.filter((call) => call.args[0] === "split-window").length;
  return { session, socket, splits };
}

async function startConcurrently(session: Session): Promise<void> {
  const { io } = fakeIo({ cwd: tempDir("launch-cwd") });
  await Promise.all(Array.from({ length: CONCURRENT_STARTS }, () => ensureSidecar(session, io)));
}

describe("starting the sidecar", () => {
  test("concurrent starts open exactly one split", async () => {
    const { session, socket, splits } = splittingSession();
    await startConcurrently(session);
    expect(splits()).toBe(1);
    expect(existsSync(sidecarLockPath(socket))).toBe(false);
  });

  test("a lock left by a dead process is taken over once", async () => {
    const { session, socket, splits } = splittingSession();
    writeFileSync(sidecarLockPath(socket), `${DEAD_PID}\n`);
    await startConcurrently(session);
    expect(splits()).toBe(1);
  });

  test("an old lock is taken over even if its pid is reused", async () => {
    const { session, socket, splits } = splittingSession();
    const lock = sidecarLockPath(socket);
    writeFileSync(lock, `${process.pid}\n`);
    const old = (Date.now() - LOCK_STALE_MS * 2) / 1000;
    utimesSync(lock, old, old);
    await startConcurrently(session);
    expect(splits()).toBe(1);
  });
});

describe("lock file", () => {
  test("only one holder at a time, and only the holder releases", () => {
    const lock = join(tempDir("lock"), "a.lock");
    expect(acquireLock(lock)).toBe(true);
    expect(acquireLock(lock)).toBe(false);
    releaseLock(lock);
    expect(acquireLock(lock)).toBe(true);
    writeFileSync(lock, "1\n");
    releaseLock(lock);
    expect(existsSync(lock)).toBe(true);
  });

  for (const [name, existing] of [
    ["from clean", undefined],
    ["over a dead owner's lock", `${DEAD_PID}\n`],
  ] as const) {
    test(`separate processes racing ${name} get exactly one winner`, async () => {
      const lock = join(tempDir("lock-race"), "race.lock");
      if (existing) writeFileSync(lock, existing);
      const startAt = Date.now() + RACE_DELAY_MS;
      const racers = Array.from({ length: RACERS }, () =>
        Bun.spawn([process.execPath, LOCK_RACER, lock, String(startAt)], { stdout: "pipe" }),
      );
      const results = await Promise.all(racers.map((racer) => new Response(racer.stdout).text()));
      expect(results.filter((result) => result === "true")).toHaveLength(1);
      expect(results.filter((result) => result === "false")).toHaveLength(RACERS - 1);
    });
  }
});
