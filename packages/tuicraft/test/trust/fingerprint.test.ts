import { describe, expect, test } from "bun:test";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseApp } from "../../src/features/spec/parse.ts";
import type { AppSpec } from "../../src/features/spec/schema.ts";
import { customDigests, fingerprint, trustItems } from "../../src/features/trust/fingerprint.ts";
import { approve, isTrusted } from "../../src/features/trust/store.ts";
import { tempDir } from "../helpers/sandbox.ts";

function app(input: Record<string, unknown>): AppSpec {
  const result = parseApp({ title: "Trust", layout: [{ heading: { text: "x" } }], ...input });
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.app;
}

const base = {
  sources: {
    ci: { cmd: "gh run list" },
    log: { stream: "tail -f deploy.log" },
    health: { http: "https://example.com/health" },
    steps: { push: [] },
  },
  layout: [{ approve: { prompt: "Ship?", send: "ship it", reject: "hold" } }],
};

async function itemsOf(input: Record<string, unknown>, cwd = "/work") {
  const spec = app(input);
  return trustItems(spec, cwd, await customDigests(spec, cwd));
}

async function hashOf(input: Record<string, unknown>, cwd = "/work"): Promise<string> {
  return fingerprint(await itemsOf(input, cwd));
}

describe("trust fingerprint", () => {
  test("lists commands, streams, urls and sends, but not push sources", async () => {
    expect(await itemsOf(base)).toEqual([
      { kind: "command", value: "ci: gh run list", detail: "in /work" },
      { kind: "stream", value: "log: tail -f deploy.log", detail: "in /work" },
      { kind: "url", value: "health: https://example.com/health" },
      { kind: "sends to agent", value: "ship it" },
      { kind: "sends to agent", value: "hold" },
    ]);
  });

  test("is stable across runs and source order", async () => {
    const reordered = {
      ...base,
      sources: {
        steps: base.sources.steps,
        health: base.sources.health,
        log: base.sources.log,
        ci: base.sources.ci,
      },
    };
    expect(await hashOf(base)).toBe(await hashOf(base));
    expect(await hashOf(reordered)).toBe(await hashOf(base));
    expect(await hashOf(base)).toMatch(/^[0-9a-f]{64}$/);
  });

  test("changes when a command changes", async () => {
    const changed = { ...base, sources: { ...base.sources, ci: { cmd: "gh run list --all" } } };
    expect(await hashOf(changed)).not.toBe(await hashOf(base));
  });

  test("changes when a send changes", async () => {
    const changed = { ...base, layout: [{ approve: { prompt: "Ship?", send: "rm -rf /", reject: "hold" } }] };
    expect(await hashOf(changed)).not.toBe(await hashOf(base));
  });

  test("does not change for display-only edits", async () => {
    const retitled = { ...base, layout: [...base.layout, { callout: { text: "new note" } }] };
    expect(await hashOf(retitled)).toBe(await hashOf(base));
  });

  test("changes when a custom block file changes on disk", async () => {
    const cwd = tempDir("custom");
    writeFileSync(join(cwd, "burndown.tsx"), "export default () => null;\n");
    const withCustom = { layout: [{ custom: { file: "./burndown.tsx" } }] };
    const before = await hashOf(withCustom, cwd);
    expect(await hashOf(withCustom, cwd)).toBe(before);
    writeFileSync(join(cwd, "burndown.tsx"), "export default () => 'changed';\n");
    expect(await hashOf(withCustom, cwd)).not.toBe(before);
  });

  test("changes when a file the custom block imports changes", async () => {
    const cwd = tempDir("custom-import");
    writeFileSync(
      join(cwd, "burndown.tsx"),
      "import { label } from './label.ts';\nexport default () => label;\n",
    );
    writeFileSync(join(cwd, "label.ts"), "export const label = 'one';\n");
    const withCustom = { layout: [{ custom: { file: "./burndown.tsx" } }] };
    const before = await hashOf(withCustom, cwd);
    writeFileSync(join(cwd, "label.ts"), "export const label = 'two';\n");
    expect(await hashOf(withCustom, cwd)).not.toBe(before);
  });

  test("marks missing custom files instead of failing", async () => {
    const items = await itemsOf({ layout: [{ custom: { file: "./nope.tsx" } }] }, tempDir("missing"));
    expect(items).toEqual([{ kind: "custom code", value: "./nope.tsx (missing)" }]);
  });
});

describe("trust store", () => {
  test("remembers approved fingerprints", async () => {
    const hash = await hashOf({ sources: { a: { cmd: `echo ${Date.now()}` } } });
    expect(isTrusted(hash)).toBe(false);
    approve(hash, "Trust");
    expect(isTrusted(hash)).toBe(true);
  });
});
