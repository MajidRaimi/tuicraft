import { describe, expect, test } from "bun:test";
import { createSidecarStore, TRUST_ARM_MS } from "../../src/features/sidecar/store.ts";
import { parseApp } from "../../src/features/spec/parse.ts";
import type { AppSpec } from "../../src/features/spec/schema.ts";
import { tempDir } from "../helpers/sandbox.ts";

function commandApp(title: string, cmd: string): AppSpec {
  const result = parseApp({ title, sources: { s: { cmd } }, layout: [{ heading: { text: "x" } }] });
  if (!result.ok) throw new Error("invalid test app");
  return result.app;
}

function clockedStore() {
  let time = 1_000;
  const store = createSidecarStore({ now: () => time });
  return {
    store,
    advance: (ms: number) => {
      time += ms;
    },
    approved: (name: string) => store.getState().apps.find((app) => app.name === name)?.trust.approved,
  };
}

const unique = () => `echo ${Date.now()}-${Math.random()}`;

describe("trust screen arming", () => {
  test("ignores y until the screen has been visible long enough", async () => {
    const { store, advance, approved } = clockedStore();
    await store.open("a", commandApp("A", unique()), tempDir("arm"));
    expect(store.answerTrust(true)).toBe(false);
    advance(TRUST_ARM_MS - 1);
    expect(store.isTrustArmed()).toBe(false);
    advance(TRUST_ARM_MS);
    expect(store.answerTrust(true)).toBe(true);
    expect(approved("a")).toBe(true);
    store.stopAll();
  });

  test("ignores n the same way", async () => {
    const { store, advance } = clockedStore();
    await store.open("a", commandApp("A", unique()), tempDir("arm"));
    expect(store.answerTrust(false)).toBe(false);
    expect(store.getState().apps).toHaveLength(1);
    advance(TRUST_ARM_MS);
    expect(store.answerTrust(false)).toBe(true);
    expect(store.getState().apps).toHaveLength(0);
  });

  test("a key pressed too early restarts the wait", async () => {
    const { store, advance } = clockedStore();
    await store.open("a", commandApp("A", unique()), tempDir("arm"));
    advance(TRUST_ARM_MS - 100);
    expect(store.answerTrust(true)).toBe(false);
    advance(200);
    expect(store.isTrustArmed()).toBe(false);
    advance(TRUST_ARM_MS);
    expect(store.isTrustArmed()).toBe(true);
  });

  test("re-arms when the app is reopened with different contents", async () => {
    const { store, advance, approved } = clockedStore();
    const cwd = tempDir("arm");
    await store.open("a", commandApp("A", unique()), cwd);
    advance(TRUST_ARM_MS * 2);
    expect(store.isTrustArmed()).toBe(true);
    await store.open("a", commandApp("A", unique()), cwd);
    expect(store.answerTrust(true)).toBe(false);
    expect(approved("a")).toBe(false);
  });

  test("a key meant for another app cannot approve a newly opened one", async () => {
    const { store, advance, approved } = clockedStore();
    const cwd = tempDir("arm");
    await store.open("first", commandApp("First", unique()), cwd);
    advance(TRUST_ARM_MS);
    store.answerTrust(true);
    expect(approved("first")).toBe(true);
    await store.open("second", commandApp("Second", unique()), cwd);
    expect(store.answerTrust(true)).toBe(false);
    expect(approved("second")).toBe(false);
    store.select(-1);
    store.select(1);
    advance(TRUST_ARM_MS - 1);
    expect(store.answerTrust(true)).toBe(false);
    store.stopAll();
  });
});
